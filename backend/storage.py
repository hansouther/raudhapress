import os
from pathlib import Path

import httpx

EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
APP_PREFIX = "raudhapress"
# Self-hosted (no EMERGENT_LLM_KEY): files go to a local folder, e.g. a Docker volume.
LOCAL_DIR = Path(os.environ.get("LOCAL_STORAGE_DIR") or Path(__file__).parent / "storage_data")
MODE = "emergent" if EMERGENT_KEY else "local"

_storage_key = None


async def _key(force: bool = False) -> str:
    global _storage_key
    if _storage_key and not force:
        return _storage_key
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY})
    r.raise_for_status()
    _storage_key = r.json()["storage_key"]
    return _storage_key


async def init_storage() -> None:
    if MODE == "emergent":
        await _key()
    else:
        LOCAL_DIR.mkdir(parents=True, exist_ok=True)


async def put_object(name: str, data: bytes, content_type: str) -> str:
    path = f"{APP_PREFIX}/uploads/{name}"
    if MODE == "local":
        LOCAL_DIR.mkdir(parents=True, exist_ok=True)
        (LOCAL_DIR / name).write_bytes(data)
        return path
    for attempt in (0, 1):
        key = await _key(force=attempt == 1)
        async with httpx.AsyncClient(timeout=120) as c:
            r = await c.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": content_type}, content=data)
        if r.status_code != 404:
            break
    r.raise_for_status()
    return r.json()["path"]


async def get_object(path: str) -> bytes:
    if MODE == "local":
        return (LOCAL_DIR / Path(path).name).read_bytes()
    for attempt in (0, 1):
        key = await _key(force=attempt == 1)
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key})
        if r.status_code != 404:
            break
    r.raise_for_status()
    return r.content
