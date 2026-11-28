import asyncio
import hashlib
import hmac
import logging
import os
import random
import re
import string
import uuid
from contextlib import suppress
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import List, Optional, Literal

import bcrypt
import httpx
import jwt
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Request, Query
from fastapi.responses import Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import storage  # noqa: E402  (reads env after load_dotenv)

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
JWT_SECRET = os.environ['JWT_SECRET']

MT_SERVER = os.environ.get('MIDTRANS_SERVER_KEY', '')
MT_CLIENT = os.environ.get('MIDTRANS_CLIENT_KEY', '')
MT_SIGN = os.environ.get('MIDTRANS_SIGNATURE_SECRET', '')
MT_PROD = os.environ.get('MIDTRANS_IS_PRODUCTION', 'false').lower() == 'true'
DEMO = not (MT_SERVER and MT_CLIENT)
SNAP_BASE = 'https://app.midtrans.com' if MT_PROD else 'https://app.sandbox.midtrans.com'
MT_API = 'https://api.midtrans.com' if MT_PROD else 'https://api.sandbox.midtrans.com'

STAGES = ["menunggu_dp", "dp_dibayar", "desain", "cetak", "finishing", "pengiriman", "selesai"]
STAGE_LABELS = {
    "menunggu_dp": "Menunggu DP", "dp_dibayar": "DP Dibayar", "desain": "Proses Desain",
    "cetak": "Proses Cetak", "finishing": "Finishing", "pengiriman": "Pengiriman", "selesai": "Selesai",
}
ALLOWED_EXT = {'.jpg', '.jpeg', '.png', '.webp', '.pdf', '.doc', '.docx', '.txt'}
MIME_TYPES = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
              '.pdf': 'application/pdf', '.doc': 'application/msword', '.txt': 'text/plain',
              '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}
MAX_UPLOAD = 20 * 1024 * 1024

INDEXES: dict[str, list[IndexModel]] = {
    "products": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "orders": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("order_number", ASCENDING)], name="order_number", unique=True),
        IndexModel([("buyer_id", ASCENDING)], name="buyer_id"),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
    ],
    "buyers": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("username", ASCENDING)], name="username", unique=True),
    ],
    "admins": [IndexModel([("username", ASCENDING)], name="username", unique=True)],
    "payment_events": [IndexModel([("event_id", ASCENDING)], name="event_id", unique=True)],
    "files": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
}

DEFAULT_SETTINGS = {
    "store_name": "RaudhaPress",
    "tagline": "Percetakan & Penerbitan Buku Custom",
    "about": "RaudhaPress membantu Anda mencetak buku sesuai keinginan: dari pilihan huruf, foto, hingga isi tulisan. [Ganti teks tentang RaudhaPress di Pengaturan Admin]",
    "hero_title": "Cetak buku impian Anda, persis seperti yang Anda bayangkan.",
    "hero_subtitle": "Pilih huruf, unggah foto, tulis naskah Anda sendiri. Bayar DP dulu, pantau progres cetak kapan saja dari portal pembeli.",
    "whatsapp_number": "6280000000000",
    "email": "[email@raudhapress.com]",
    "address": "[Alamat RaudhaPress]",
    "instagram": "",
    "operating_hours": "[Senin - Sabtu, 08.00 - 17.00]",
    "default_dp_percent": 50,
    "bank_accounts": [
        {"id": "bca", "bank": "BCA", "logo": "/images/payment/bca.png", "account_number": "[No. Rekening BCA]", "account_name": "[Atas Nama]"},
        {"id": "mandiri", "bank": "Mandiri", "logo": "/images/payment/mandiri.png", "account_number": "[No. Rekening Mandiri]", "account_name": "[Atas Nama]"},
    ],
}

app = FastAPI()
api = APIRouter(prefix="/api")
FAILED_LOGINS: dict[str, list[datetime]] = {}
MAX_FAILS, FAIL_WINDOW = 8, timedelta(minutes=15)


def throttle_key(request: Request, username: str, role: str) -> str:
    return f"{role}:{username.strip().lower()}"


def check_throttle(key: str) -> None:
    cutoff = datetime.now(timezone.utc) - FAIL_WINDOW
    FAILED_LOGINS[key] = [t for t in FAILED_LOGINS.get(key, []) if t > cutoff]
    if len(FAILED_LOGINS[key]) >= MAX_FAILS:
        raise HTTPException(429, "Terlalu banyak percobaan login. Coba lagi 15 menit lagi.")


def record_fail(key: str) -> None:
    FAILED_LOGINS.setdefault(key, []).append(datetime.now(timezone.utc))
bearer = HTTPBearer(auto_error=False)
log = logging.getLogger("raudhapress")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def make_token(sub: str, role: str) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=30 if role == "buyer" else 1)
    return jwt.encode({"sub": sub, "role": role, "exp": exp}, JWT_SECRET, algorithm="HS256")


def decode(creds: Optional[HTTPAuthorizationCredentials], role: str) -> Optional[str]:
    if not creds:
        return None
    try:
        data = jwt.decode(creds.credentials, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    return data["sub"] if data.get("role") == role else None


async def require_admin(creds=Depends(bearer)) -> str:
    sub = decode(creds, "admin")
    if not sub:
        raise HTTPException(401, "Silakan login sebagai admin")
    return sub


async def require_buyer(creds=Depends(bearer)) -> dict:
    sub = decode(creds, "buyer")
    buyer = await db.buyers.find_one({"id": sub}, {"_id": 0}) if sub else None
    if not buyer:
        raise HTTPException(401, "Silakan login ke portal pembeli")
    return buyer


async def optional_buyer(creds=Depends(bearer)) -> Optional[dict]:
    sub = decode(creds, "buyer")
    return await db.buyers.find_one({"id": sub}, {"_id": 0}) if sub else None


async def get_settings() -> dict:
    doc = await db.settings.find_one({"key": "store"}, {"_id": 0, "key": 0}) or {}
    return {**DEFAULT_SETTINGS, **doc}


# ---------- Models ----------
class Option(BaseModel):
    label: str = Field(min_length=1)
    extra: int = Field(0, ge=0)


class ProductIn(BaseModel):
    name: str = Field(min_length=2)
    category: str = "Buku"
    description: str = ""
    image_url: str = ""
    base_price: int = Field(gt=0)
    dp_percent: int = Field(50, ge=1, le=100)
    min_qty: int = Field(1, ge=1)
    estimate_days: int = Field(14, ge=1)
    size_options: List[Option] = []
    cover_options: List[Option] = []
    paper_options: List[Option] = []
    features: List[str] = []
    active: bool = True


class FileRef(BaseModel):
    url: str
    name: str = ""


class Customization(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    subtitle: str = Field("", max_length=200)
    author: str = Field("", max_length=150)
    title_font: str = "Playfair Display"
    body_font: str = "Lora"
    title_size: int = Field(36, ge=12, le=96)
    body_size: int = Field(11, ge=8, le=24)
    text_color: str = Field("#FFFFFF", pattern=r"^#[0-9A-Fa-f]{6}$")
    cover_color: str = Field("#722E21", pattern=r"^#[0-9A-Fa-f]{6}$")
    cover_photo: Optional[FileRef] = None
    inside_photos: List[FileRef] = Field(default_factory=list, max_length=30)
    manuscript_text: str = Field("", max_length=200000)
    manuscript_file: Optional[FileRef] = None
    dedication: str = Field("", max_length=3000)
    notes: str = Field("", max_length=3000)


class Customer(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=8, max_length=20)
    email: str = Field("", max_length=120)
    address: str = Field(min_length=5, max_length=500)


class OrderIn(BaseModel):
    product_id: str
    quantity: int = Field(ge=1, le=100000)
    size: str = ""
    cover: str = ""
    paper: str = ""
    customization: Customization
    customer: Customer
    existing_username: str = ""
    existing_order_number: str = ""


class LoginIn(BaseModel):
    username: str
    password: str


class PayIn(BaseModel):
    phase: Literal["dp", "pelunasan", "full"]


class StageIn(BaseModel):
    stage: Literal["menunggu_dp", "dp_dibayar", "desain", "cetak", "finishing", "pengiriman", "selesai"]
    note: str = ""


class ManualPayIn(BaseModel):
    phase: Literal["dp", "pelunasan"]
    note: str = "Pembayaran dikonfirmasi admin"


class PasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6)


class BankAccount(BaseModel):
    id: str = Field(min_length=1, max_length=40)
    bank: str = Field(min_length=1, max_length=60)
    logo: str = ""
    account_number: str = Field(min_length=1, max_length=60)
    account_name: str = Field("", max_length=100)


class ProofIn(BaseModel):
    phase: Literal["dp", "pelunasan", "full"]
    method: Literal["transfer", "midtrans"]
    bank_account_id: str = ""
    file: FileRef
    note: str = Field("", max_length=500)


class ProofReviewIn(BaseModel):
    action: Literal["approve", "reject"]
    note: str = Field("", max_length=500)


class SettingsIn(BaseModel):
    store_name: str
    tagline: str = ""
    about: str = ""
    hero_title: str = ""
    hero_subtitle: str = ""
    whatsapp_number: str = Field(pattern=r"^[0-9]{8,16}$")
    email: str = ""
    address: str = ""
    instagram: str = ""
    operating_hours: str = ""
    default_dp_percent: int = Field(50, ge=1, le=100)
    bank_accounts: List[BankAccount] = Field(default_factory=list, max_length=20)


# ---------- Helpers ----------
def normalize_phone(p: str) -> str:
    digits = re.sub(r"\D", "", p)
    if digits.startswith("0"):
        digits = "62" + digits[1:]
    return digits


async def new_order_number() -> str:
    while True:
        num = "RP" + datetime.now(timezone.utc).strftime("%y%m%d") + "".join(random.choices(string.digits, k=4))
        if not await db.orders.find_one({"order_number": num}, {"_id": 1}):
            return num


async def new_username(name: str) -> str:
    base = re.sub(r"[^a-z]", "", name.lower().split()[0])[:12] or "pembeli"
    while True:
        uname = base + "".join(random.choices(string.digits, k=4))
        if not await db.buyers.find_one({"username": uname}, {"_id": 1}):
            return uname


def pick_option(options: list, label: str, kind: str) -> dict:
    if not options:
        return {"label": "", "extra": 0}
    for o in options:
        if o["label"] == label:
            return o
    raise HTTPException(400, f"Pilihan {kind} tidak valid")


def payment_status(order: dict) -> str:
    p = order["payments"]
    if p["pelunasan"]["status"] == "paid" and p["dp"]["status"] == "paid":
        return "lunas"
    if p["dp"]["status"] == "paid":
        return "dp"
    return "belum_bayar"


def public_order(order: dict) -> dict:
    order.pop("_id", None)
    order["payment_status"] = payment_status(order)
    order["stage_label"] = STAGE_LABELS[order["stage"]]
    order.setdefault("payment_proofs", [])
    order["pending_proofs"] = sum(1 for p in order["payment_proofs"] if p["status"] == "pending")
    return order


async def apply_payment(order_number: str, phase: str, source: str) -> None:
    order = await db.orders.find_one({"order_number": order_number}, {"_id": 0})
    if not order:
        return
    phases = ["dp", "pelunasan"] if phase == "full" else [phase]
    sets, events = {}, []
    for ph in phases:
        if order["payments"][ph]["status"] != "paid":
            sets[f"payments.{ph}.status"] = "paid"
            sets[f"payments.{ph}.paid_at"] = now_iso()
            sets[f"payments.{ph}.method"] = source
            label = "DP" if ph == "dp" else "Pelunasan"
            events.append({"stage": order["stage"], "note": f"{label} diterima ({source})", "at": now_iso()})
    if not sets:
        return
    if "payments.dp.status" in sets and order["stage"] == "menunggu_dp":
        sets["stage"] = "dp_dibayar"
        events.append({"stage": "dp_dibayar", "note": "Pesanan masuk antrean produksi", "at": now_iso()})
    await db.orders.update_one({"order_number": order_number}, {"$set": sets, "$push": {"timeline": {"$each": events}}})
    fresh = await db.orders.find_one({"order_number": order_number}, {"_id": 0, "payments": 1, "payment_proofs": 1})
    paid = {ph for ph in ("dp", "pelunasan") if fresh["payments"][ph]["status"] == "paid"}
    for p in fresh.get("payment_proofs", []):
        covered = {"dp", "pelunasan"} if p["phase"] == "full" else {p["phase"]}
        if p["status"] == "pending" and (covered & paid):
            await db.orders.update_one({"order_number": order_number, "payment_proofs.id": p["id"]}, {"$set": {
                "payment_proofs.$.status": "closed", "payment_proofs.$.admin_note": f"Tahap ini sudah tercatat lunas ({source})",
                "payment_proofs.$.reviewed_at": now_iso()}})


def phase_amount(order: dict, phase: str) -> int:
    pr = order["pricing"]
    return {"dp": pr["dp_amount"], "pelunasan": pr["remaining"], "full": pr["total"]}[phase]


def validate_phase(order: dict, phase: str) -> None:
    dp, rest = order["payments"]["dp"]["status"], order["payments"]["pelunasan"]["status"]
    if phase in ("dp", "full") and dp == "paid":
        raise HTTPException(409, "DP sudah dibayar")
    if phase == "pelunasan":
        if dp != "paid":
            raise HTTPException(409, "Bayar DP terlebih dahulu")
        if rest == "paid":
            raise HTTPException(409, "Pesanan sudah lunas")


async def owned_order(order_number: str, buyer: dict) -> dict:
    order = await db.orders.find_one({"order_number": order_number.upper(), "buyer_id": buyer["id"]}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Pesanan tidak ditemukan")
    return order


# ---------- Public ----------
@api.get("/")
async def root():
    return {"message": "RaudhaPress API"}


@api.get("/settings")
async def public_settings():
    s = await get_settings()
    s.update({"payment_demo": DEMO, "midtrans_client_key": MT_CLIENT, "snap_url": f"{SNAP_BASE}/snap/snap.js",
              "stages": [{"key": k, "label": STAGE_LABELS[k]} for k in STAGES]})
    return s


@api.get("/products")
async def list_products():
    return await db.products.find({"active": True}, {"_id": 0}).sort("created_at", 1).to_list(200)


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid, "active": True}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Produk tidak ditemukan")
    return p


@api.post("/uploads")
async def upload_file(file: UploadFile = File(...)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, "Format file tidak didukung (gunakan JPG, PNG, WEBP, PDF, DOC, DOCX, TXT)")
    chunks, size = [], 0
    while chunk := await file.read(1024 * 1024):
        size += len(chunk)
        if size > MAX_UPLOAD:
            raise HTTPException(400, "Ukuran file maksimal 20MB")
        chunks.append(chunk)
    fid = uuid.uuid4().hex
    ctype = MIME_TYPES[ext]
    try:
        spath = await storage.put_object(f"{fid}{ext}", b"".join(chunks), ctype)
    except Exception as exc:
        log.error("upload failed: %s", exc)
        raise HTTPException(502, "Gagal menyimpan file, coba lagi")
    await db.files.insert_one({"id": fid, "storage_path": spath, "name": file.filename, "content_type": ctype,
                               "size": size, "is_deleted": False, "created_at": now_iso()})
    return {"url": f"/api/uploads/{fid}", "name": file.filename}


@api.get("/uploads/{fid}")
async def get_upload(fid: str):
    rec = await db.files.find_one({"id": fid, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "File tidak ditemukan")
    try:
        data = await storage.get_object(rec["storage_path"])
    except Exception:
        raise HTTPException(404, "File tidak ditemukan")
    headers = {"Cache-Control": "public, max-age=86400", "Content-Disposition": f'inline; filename="{fid}{Path(rec["storage_path"]).suffix}"'}
    return Response(content=data, media_type=rec["content_type"], headers=headers)


@api.post("/orders")
async def create_order(body: OrderIn, current: Optional[dict] = Depends(optional_buyer)):
    product = await db.products.find_one({"id": body.product_id, "active": True}, {"_id": 0})
    if not product:
        raise HTTPException(404, "Produk tidak ditemukan")
    if body.quantity < product["min_qty"]:
        raise HTTPException(400, f"Minimal pemesanan {product['min_qty']} eksemplar")
    size = pick_option(product["size_options"], body.size, "ukuran")
    cover = pick_option(product["cover_options"], body.cover, "cover")
    paper = pick_option(product["paper_options"], body.paper, "kertas")
    c = body.customization
    if not (c.manuscript_text.strip() or c.manuscript_file):
        raise HTTPException(400, "Isi naskah wajib diisi (ketik langsung atau unggah file)")

    buyer, is_new = current, False
    if not buyer and body.existing_username.strip():
        cand = await db.buyers.find_one({"username": body.existing_username.strip().lower()}, {"_id": 0})
        ok = cand and await db.orders.find_one(
            {"buyer_id": cand["id"], "order_number": body.existing_order_number.strip().upper()}, {"_id": 1})
        if not ok:
            raise HTTPException(400, "Username atau nomor pesanan akun lama tidak cocok")
        buyer = cand

    unit = product["base_price"] + size["extra"] + cover["extra"] + paper["extra"]
    total = unit * body.quantity
    dp_amount = round(total * product["dp_percent"] / 100)
    number = await new_order_number()
    if not buyer:
        is_new = True
        buyer = {"id": str(uuid.uuid4()), "username": await new_username(body.customer.name),
                 "name": body.customer.name, "phone": normalize_phone(body.customer.phone),
                 "email": body.customer.email, "first_order_number": number, "created_at": now_iso()}
        await db.buyers.insert_one(dict(buyer))
        buyer.pop("_id", None)

    order = {
        "id": str(uuid.uuid4()), "order_number": number, "buyer_id": buyer["id"], "buyer_username": buyer["username"],
        "customer": {**body.customer.model_dump(), "phone": normalize_phone(body.customer.phone)},
        "product": {"id": product["id"], "name": product["name"], "image_url": product["image_url"],
                    "estimate_days": product["estimate_days"]},
        "quantity": body.quantity, "size": size["label"], "cover": cover["label"], "paper": paper["label"],
        "customization": c.model_dump(),
        "pricing": {"unit_price": unit, "total": total, "dp_percent": product["dp_percent"],
                    "dp_amount": dp_amount, "remaining": total - dp_amount},
        "payments": {"dp": {"amount": dp_amount, "status": "unpaid"},
                     "pelunasan": {"amount": total - dp_amount, "status": "unpaid"}},
        "stage": "menunggu_dp",
        "timeline": [{"stage": "menunggu_dp", "note": "Pesanan dibuat, menunggu pembayaran DP", "at": now_iso()}],
        "created_at": now_iso(),
    }
    await db.orders.insert_one(dict(order))
    return {"order": public_order(order), "token": make_token(buyer["id"], "buyer"),
            "account": {"username": buyer["username"], "password": buyer.get("first_order_number", number),
                        "is_new": is_new}}


# ---------- Buyer portal ----------
@api.post("/buyer/login")
async def buyer_login(body: LoginIn, request: Request):
    key = throttle_key(request, body.username, "buyer")
    check_throttle(key)
    buyer = await db.buyers.find_one({"username": body.username.strip().lower()}, {"_id": 0})
    ok = buyer and await db.orders.find_one(
        {"buyer_id": buyer["id"], "order_number": body.password.strip().upper()}, {"_id": 1})
    if not ok:
        record_fail(key)
        raise HTTPException(401, "Username atau nomor pesanan salah")
    return {"token": make_token(buyer["id"], "buyer"), "buyer": buyer}


@api.get("/buyer/me")
async def buyer_me(buyer: dict = Depends(require_buyer)):
    orders = await db.orders.find({"buyer_id": buyer["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return {"buyer": buyer, "orders": [public_order(o) for o in orders]}


@api.get("/buyer/orders/{num}")
async def buyer_order(num: str, buyer: dict = Depends(require_buyer)):
    return public_order(await owned_order(num, buyer))


@api.post("/buyer/orders/{num}/pay")
async def buyer_pay(num: str, body: PayIn, buyer: dict = Depends(require_buyer)):
    order = await owned_order(num, buyer)
    validate_phase(order, body.phase)
    amount = phase_amount(order, body.phase)
    if DEMO:
        return {"mode": "demo", "amount": amount}
    mt_id = f"{order['order_number']}~{body.phase}~{uuid.uuid4().hex[:6]}"
    label = {"dp": "DP", "pelunasan": "Pelunasan", "full": "Lunas"}[body.phase]
    payload = {
        "transaction_details": {"order_id": mt_id, "gross_amount": amount},
        "item_details": [{"id": order["product"]["id"][:50], "price": amount, "quantity": 1,
                          "name": f"{label} {order['order_number']}"[:50]}],
        "customer_details": {"first_name": order["customer"]["name"], "phone": order["customer"]["phone"],
                             "email": order["customer"]["email"] or None},
    }
    async with httpx.AsyncClient(timeout=20) as hc:
        r = await hc.post(f"{SNAP_BASE}/snap/v1/transactions", json=payload, auth=(MT_SERVER, ""))
    if r.status_code != 201:
        log.error("Midtrans token error %s %s", r.status_code, r.text[:300])
        raise HTTPException(502, "Gagal membuat transaksi Midtrans")
    await db.orders.update_one({"id": order["id"]}, {"$set": {"last_tx": {"id": mt_id, "phase": body.phase, "at": now_iso()}}})
    return {"mode": "midtrans", "token": r.json()["token"], "amount": amount}


@api.post("/buyer/orders/{num}/demo-pay")
async def buyer_demo_pay(num: str, body: PayIn, buyer: dict = Depends(require_buyer)):
    if not DEMO:
        raise HTTPException(404, "Mode demo tidak aktif")
    order = await owned_order(num, buyer)
    validate_phase(order, body.phase)
    await apply_payment(order["order_number"], body.phase, "Demo")
    return public_order(await owned_order(num, buyer))


@api.post("/buyer/orders/{num}/proofs")
async def buyer_send_proof(num: str, body: ProofIn, buyer: dict = Depends(require_buyer)):
    order = await owned_order(num, buyer)
    validate_phase(order, body.phase)
    if not body.file.url.startswith("/api/uploads/") or not await db.files.find_one(
            {"id": body.file.url.rsplit("/", 1)[-1], "is_deleted": False}, {"_id": 1}):
        raise HTTPException(400, "File bukti tidak valid")
    group = {"dp", "full"} if body.phase in ("dp", "full") else {"pelunasan"}
    if any(p["status"] == "pending" and p["phase"] in group for p in order.get("payment_proofs", [])):
        raise HTTPException(409, "Bukti pembayaran untuk tahap ini sedang diverifikasi admin")
    bank = None
    if body.method == "transfer":
        accounts = (await get_settings())["bank_accounts"]
        bank = next((a for a in accounts if a["id"] == body.bank_account_id), None)
        if not bank:
            raise HTTPException(400, "Pilih rekening tujuan transfer")
    proof = {"id": uuid.uuid4().hex[:12], "phase": body.phase, "method": body.method, "bank": bank,
             "amount": phase_amount(order, body.phase), "file": body.file.model_dump(), "note": body.note.strip(),
             "status": "pending", "created_at": now_iso()}
    label = {"dp": "DP", "pelunasan": "Pelunasan", "full": "Lunas"}[body.phase]
    entry = {"stage": order["stage"], "note": f"Bukti pembayaran {label} dikirim, menunggu verifikasi admin", "at": now_iso()}
    await db.orders.update_one({"id": order["id"]}, {"$push": {"payment_proofs": proof, "timeline": entry}})
    return public_order(await owned_order(num, buyer))


@api.post("/buyer/orders/{num}/check-payment")
async def buyer_check_payment(num: str, buyer: dict = Depends(require_buyer)):
    order = await owned_order(num, buyer)
    tx = order.get("last_tx")
    if tx and not DEMO:
        async with httpx.AsyncClient(timeout=20) as hc:
            r = await hc.get(f"{MT_API}/v2/{tx['id']}/status", auth=(MT_SERVER, ""))
        data = r.json() if r.status_code == 200 else {}
        await handle_midtrans_status(data)
    return public_order(await owned_order(num, buyer))


async def handle_midtrans_status(data: dict) -> None:
    status, fraud = data.get("transaction_status"), data.get("fraud_status")
    if status not in ("settlement", "capture") or (status == "capture" and fraud not in (None, "accept")):
        return
    parts = str(data.get("order_id", "")).split("~")
    if len(parts) != 3 or parts[1] not in ("dp", "pelunasan", "full"):
        return
    order = await db.orders.find_one({"order_number": parts[0]}, {"_id": 0})
    if not order or int(float(data.get("gross_amount", 0))) != phase_amount(order, parts[1]):
        return
    await apply_payment(parts[0], parts[1], f"Midtrans {data.get('payment_type', '')}".strip())


@api.post("/payments/midtrans/notification")
async def midtrans_notification(request: Request):
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(400, "Body tidak valid")
    if not isinstance(body, dict):
        raise HTTPException(400, "Body tidak valid")
    fields = [str(body.get(k, "")) for k in ("order_id", "status_code", "gross_amount")]
    sig = str(body.get("signature_key", ""))
    secrets_ = [s for s in (MT_SIGN, MT_SERVER) if s]
    valid = any(hmac.compare_digest(hashlib.sha512(("".join(fields) + s).encode()).hexdigest(), sig) for s in secrets_)
    if not valid:
        raise HTTPException(403, "Signature tidak valid")
    try:
        await db.payment_events.insert_one({"event_id": sig + str(body.get("transaction_status")), "body": body, "at": now_iso()})
    except Exception:
        return {"ok": True}
    await handle_midtrans_status(body)
    return {"ok": True}


# ---------- Admin portal ----------
@api.post("/admin/login")
async def admin_login(body: LoginIn, request: Request):
    key = throttle_key(request, body.username, "admin")
    check_throttle(key)
    admin = await db.admins.find_one({"username": body.username.strip().lower()}, {"_id": 0})
    if not admin or not bcrypt.checkpw(body.password.encode(), admin["password_hash"].encode()):
        record_fail(key)
        raise HTTPException(401, "Username atau password admin salah")
    return {"token": make_token(admin["username"], "admin"), "username": admin["username"]}


@api.put("/admin/password")
async def admin_password(body: PasswordIn, username: str = Depends(require_admin)):
    admin = await db.admins.find_one({"username": username}, {"_id": 0})
    if not bcrypt.checkpw(body.current_password.encode(), admin["password_hash"].encode()):
        raise HTTPException(400, "Password lama salah")
    hashed = bcrypt.hashpw(body.new_password.encode(), bcrypt.gensalt()).decode()
    await db.admins.update_one({"username": username}, {"$set": {"password_hash": hashed}})
    return {"ok": True}


@api.get("/admin/stats")
async def admin_stats(_: str = Depends(require_admin)):
    orders = await db.orders.find({}, {"_id": 0, "stage": 1, "payments": 1, "pricing": 1, "payment_proofs": 1}).to_list(100000)
    revenue = sum(o["payments"][ph]["amount"] for o in orders for ph in ("dp", "pelunasan") if o["payments"][ph]["status"] == "paid")
    outstanding = sum(o["payments"][ph]["amount"] for o in orders for ph in ("dp", "pelunasan") if o["payments"][ph]["status"] != "paid")
    recent = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).limit(6).to_list(6)
    return {
        "total_orders": len(orders),
        "active_orders": sum(1 for o in orders if o["stage"] not in ("selesai", "menunggu_dp")),
        "waiting_dp": sum(1 for o in orders if o["payments"]["dp"]["status"] != "paid"),
        "pending_proofs": sum(1 for o in orders for p in o.get("payment_proofs", []) if p["status"] == "pending"),
        "revenue": revenue, "outstanding": outstanding,
        "by_stage": [{"key": k, "label": STAGE_LABELS[k], "count": sum(1 for o in orders if o["stage"] == k)} for k in STAGES],
        "recent": [public_order(o) for o in recent],
    }


@api.get("/admin/orders")
async def admin_orders(q: str = "", stage: str = "", _: str = Depends(require_admin)):
    flt: dict = {}
    if stage in STAGES:
        flt["stage"] = stage
    if q.strip():
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        flt["$or"] = [{"order_number": rx}, {"customer.name": rx}, {"customer.phone": rx}, {"buyer_username": rx}]
    orders = await db.orders.find(flt, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [public_order(o) for o in orders]


async def admin_order_or_404(oid: str) -> dict:
    order = await db.orders.find_one({"id": oid}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Pesanan tidak ditemukan")
    return order


@api.get("/admin/orders/{oid}")
async def admin_order(oid: str, _: str = Depends(require_admin)):
    return public_order(await admin_order_or_404(oid))


@api.patch("/admin/orders/{oid}/stage")
async def admin_stage(oid: str, body: StageIn, _: str = Depends(require_admin)):
    await admin_order_or_404(oid)
    entry = {"stage": body.stage, "note": body.note.strip() or f"Status diubah ke {STAGE_LABELS[body.stage]}", "at": now_iso()}
    await db.orders.update_one({"id": oid}, {"$set": {"stage": body.stage}, "$push": {"timeline": entry}})
    return public_order(await admin_order_or_404(oid))


@api.patch("/admin/orders/{oid}/payment")
async def admin_payment(oid: str, body: ManualPayIn, _: str = Depends(require_admin)):
    order = await admin_order_or_404(oid)
    validate_phase(order, body.phase)
    await apply_payment(order["order_number"], body.phase, body.note.strip() or "Konfirmasi admin")
    return public_order(await admin_order_or_404(oid))


@api.patch("/admin/orders/{oid}/proofs/{pid}")
async def admin_review_proof(oid: str, pid: str, body: ProofReviewIn, _: str = Depends(require_admin)):
    order = await admin_order_or_404(oid)
    proof = next((p for p in order.get("payment_proofs", []) if p["id"] == pid), None)
    if not proof:
        raise HTTPException(404, "Bukti pembayaran tidak ditemukan")
    if proof["status"] != "pending":
        raise HTTPException(409, "Bukti ini sudah diproses")
    status = "approved" if body.action == "approve" else "rejected"
    if status == "approved":
        validate_phase(order, proof["phase"])
    await db.orders.update_one({"id": oid, "payment_proofs.id": pid}, {"$set": {
        "payment_proofs.$.status": status, "payment_proofs.$.admin_note": body.note.strip(),
        "payment_proofs.$.reviewed_at": now_iso()}})
    if status == "approved":
        source = f"Transfer {proof['bank']['bank']}" if proof.get("bank") else "Midtrans (bukti dikirim)"
        await apply_payment(order["order_number"], proof["phase"], source)
    else:
        entry = {"stage": order["stage"], "note": f"Bukti pembayaran ditolak{': ' + body.note.strip() if body.note.strip() else ''}", "at": now_iso()}
        await db.orders.update_one({"id": oid}, {"$push": {"timeline": entry}})
    return public_order(await admin_order_or_404(oid))


@api.delete("/admin/orders/{oid}")
async def admin_delete_order(oid: str, _: str = Depends(require_admin)):
    order = await admin_order_or_404(oid)
    await db.orders.delete_one({"id": oid})
    if not await db.orders.count_documents({"buyer_id": order["buyer_id"]}, limit=1):
        await db.buyers.delete_one({"id": order["buyer_id"]})
    else:
        rest = await db.orders.find_one({"buyer_id": order["buyer_id"]}, {"_id": 0, "order_number": 1}, sort=[("created_at", 1)])
        await db.buyers.update_one({"id": order["buyer_id"], "first_order_number": order["order_number"]},
                                   {"$set": {"first_order_number": rest["order_number"]}})
    return {"ok": True}


@api.get("/admin/products")
async def admin_products(_: str = Depends(require_admin)):
    return await db.products.find({}, {"_id": 0}).sort("created_at", 1).to_list(500)


@api.post("/admin/products")
async def admin_create_product(body: ProductIn, _: str = Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump(), "created_at": now_iso()}
    await db.products.insert_one(dict(doc))
    return doc


@api.put("/admin/products/{pid}")
async def admin_update_product(pid: str, body: ProductIn, _: str = Depends(require_admin)):
    res = await db.products.update_one({"id": pid}, {"$set": body.model_dump()})
    if not res.matched_count:
        raise HTTPException(404, "Produk tidak ditemukan")
    return await db.products.find_one({"id": pid}, {"_id": 0})


@api.delete("/admin/products/{pid}")
async def admin_delete_product(pid: str, _: str = Depends(require_admin)):
    await db.products.delete_one({"id": pid})
    return {"ok": True}


@api.put("/admin/settings")
async def admin_settings(body: SettingsIn, _: str = Depends(require_admin)):
    await db.settings.update_one({"key": "store"}, {"$set": body.model_dump()}, upsert=True)
    return await get_settings()


@api.get("/admin/buyers")
async def admin_buyers(_: str = Depends(require_admin)):
    buyers = await db.buyers.find({}, {"_id": 0}).sort("created_at", -1).to_list(2000)
    for b in buyers:
        b["order_count"] = await db.orders.count_documents({"buyer_id": b["id"]})
    return buyers


# ---------- Seed ----------
SEED_PRODUCTS = [
    {"name": "Buku Yasin & Tahlil Custom", "category": "Buku Islami", "image_url": "/images/books1.jpg",
     "description": "Buku Yasin dan Tahlil dengan cover, foto almarhum/almarhumah, dan kata pengantar sesuai keinginan keluarga.",
     "base_price": 15000, "min_qty": 50, "estimate_days": 10,
     "size_options": [{"label": "A6 (10.5 x 14.8 cm)", "extra": 0}, {"label": "A5 (14.8 x 21 cm)", "extra": 5000}],
     "cover_options": [{"label": "Softcover", "extra": 0}, {"label": "Hardcover", "extra": 12000}],
     "paper_options": [{"label": "HVS 70gr", "extra": 0}, {"label": "Book Paper 57gr", "extra": 1500}],
     "features": ["Foto & doa custom", "Pilihan huruf Arab & latin", "Cover emboss tersedia"]},
    {"name": "Buku Kenangan / Album Foto", "category": "Buku Foto", "image_url": "/images/books2.jpg",
     "description": "Abadikan momen pernikahan, wisuda, atau keluarga dalam buku foto full color dengan tulisan Anda sendiri.",
     "base_price": 85000, "min_qty": 1, "estimate_days": 14,
     "size_options": [{"label": "20 x 20 cm", "extra": 0}, {"label": "A4 Landscape", "extra": 25000}],
     "cover_options": [{"label": "Hardcover Doff", "extra": 0}, {"label": "Hardcover Kain Linen", "extra": 40000}],
     "paper_options": [{"label": "Art Paper 150gr", "extra": 0}, {"label": "Art Carton 210gr", "extra": 20000}],
     "features": ["Full color", "Hingga 30 foto isi", "Judul & caption custom"]},
    {"name": "Cetak Buku Karya Sendiri (Novel/Antologi)", "category": "Self Publishing", "image_url": "/images/manuscript.jpg",
     "description": "Cetak naskah novel, puisi, atau antologi Anda lengkap dengan layout, pilihan font isi, dan desain cover.",
     "base_price": 45000, "min_qty": 10, "estimate_days": 21,
     "size_options": [{"label": "A5 (14.8 x 21 cm)", "extra": 0}, {"label": "B5 (17.6 x 25 cm)", "extra": 8000}],
     "cover_options": [{"label": "Softcover Laminasi Doff", "extra": 0}, {"label": "Hardcover", "extra": 20000}],
     "paper_options": [{"label": "Book Paper 57gr", "extra": 0}, {"label": "HVS 80gr", "extra": 3000}],
     "features": ["Layout naskah", "Desain cover", "Pilihan font isi"]},
]


async def seed() -> None:
    username = os.environ['ADMIN_USERNAME'].strip().lower()
    if not await db.admins.find_one({"username": username}):
        hashed = bcrypt.hashpw(os.environ['ADMIN_PASSWORD'].encode(), bcrypt.gensalt()).decode()
        await db.admins.insert_one({"username": username, "password_hash": hashed, "created_at": now_iso()})
    if await db.products.count_documents({}) == 0:
        for p in SEED_PRODUCTS:
            doc = ProductIn(**p).model_dump()
            await db.products.insert_one({"id": str(uuid.uuid4()), **doc, "created_at": now_iso()})


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                log.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("startup")
async def startup():
    await seed()
    try:
        await storage.init_storage()
        log.info("Storage ready (%s)", storage.MODE)
    except Exception as exc:
        log.error("Storage init failed: %s", exc)
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def shutdown():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
