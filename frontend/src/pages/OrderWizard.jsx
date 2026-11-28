import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SiteHeader } from "@/components/site/SiteHeader";
import { BookPreview, PagePreview } from "@/components/BookPreview";
import { StepProduct } from "@/components/wizard/StepProduct";
import { StepCustomize } from "@/components/wizard/StepCustomize";
import { StepCustomer } from "@/components/wizard/StepCustomer";
import { PriceSummary, calcPrice } from "@/components/wizard/PriceSummary";
import { api, errMsg, TOKENS } from "@/lib/api";

const STEP_TITLES = ["Produk & Jumlah", "Kustomisasi Buku", "Data Pemesan", "Tinjau & Pesan"];
const INITIAL_C = {
  title: "", subtitle: "", author: "", title_font: "Playfair Display", body_font: "Lora", title_size: 40, body_size: 11,
  text_color: "#FFFFFF", cover_color: "#722E21", cover_photo: null, inside_photos: [], manuscript_text: "",
  manuscript_file: null, dedication: "", notes: "",
};

const validate = (step, form, c, cust, acc, product) => {
  if (step === 0) {
    if (!product) return "Pilih jenis buku terlebih dahulu";
    if ((Number(form.quantity) || 0) < product.min_qty) return `Minimal pemesanan ${product.min_qty} eksemplar`;
  }
  if (step === 1) {
    if (!c.title.trim()) return "Judul buku wajib diisi";
    if (!c.manuscript_text.trim() && !c.manuscript_file) return "Isi naskah: ketik langsung atau unggah file";
  }
  if (step === 2) {
    if (cust.name.trim().length < 2) return "Nama wajib diisi";
    if (cust.phone.replace(/\D/g, "").length < 9) return "Nomor WhatsApp tidak valid";
    if (cust.address.trim().length < 5) return "Alamat pengiriman wajib diisi";
    if (acc.use && (!acc.username.trim() || !acc.order_number.trim())) return "Lengkapi username & nomor pesanan akun lama";
  }
  return "";
};

const ReviewRow = ({ k, v }) => (
  <div className="flex justify-between gap-6 border-b border-paper-200 py-2 text-sm"><span className="text-ink-500">{k}</span><span className="text-right font-medium">{v || "-"}</span></div>
);

export default function OrderWizard() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: () => api.get("/products").then((r) => r.data) });
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ product_id: "", quantity: 1, size: "", cover: "", paper: "" });
  const [c, setCState] = useState(INITIAL_C);
  const [cust, setCustState] = useState({ name: "", phone: "", email: "", address: "" });
  const [acc, setAccState] = useState({ use: false, username: "", order_number: "" });
  const [me, setMe] = useState(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (p) => setForm((f) => ({ ...f, ...p }));
  const setC = (p) => setCState((x) => ({ ...x, ...p }));
  const setCust = (p) => setCustState((x) => ({ ...x, ...p }));
  const setAcc = (p) => setAccState((x) => ({ ...x, ...p }));
  const product = useMemo(() => products.find((p) => p.id === form.product_id), [products, form.product_id]);
  const price = calcPrice(product, form);

  useEffect(() => {
    const p = products.find((x) => x.id === productId) || (!productId && products.length === 1 ? products[0] : null);
    if (p && !form.product_id) {
      set({ product_id: p.id, quantity: p.min_qty, size: p.size_options[0]?.label || "", cover: p.cover_options[0]?.label || "", paper: p.paper_options[0]?.label || "" });
    }
  }, [products, productId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!localStorage.getItem(TOKENS.buyer)) return;
    api.get("/buyer/me", { quiet: true }).then(({ data }) => {
      setMe(data.buyer);
      setCust({ name: data.buyer.name, phone: data.buyer.phone, email: data.buyer.email || "", address: data.orders[0]?.customer.address || "" });
    }).catch(() => localStorage.removeItem(TOKENS.buyer));
  }, []);

  const next = () => {
    const err = validate(step, form, c, cust, acc, product);
    if (err) return toast.error(err);
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    if (!agree) return toast.error("Centang persetujuan terlebih dahulu");
    setBusy(true);
    try {
      const { data } = await api.post("/orders", {
        ...form, quantity: Number(form.quantity), customization: c, customer: cust,
        existing_username: acc.use ? acc.username : "", existing_order_number: acc.use ? acc.order_number : "",
      });
      localStorage.setItem(TOKENS.buyer, data.token);
      sessionStorage.setItem(`rp_account_${data.order.order_number}`, JSON.stringify(data.account));
      navigate(`/pesanan/sukses/${data.order.order_number}`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper-50" data-testid="order-wizard-page">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-10 lg:py-14">
        <Link to="/" className="text-sm text-ink-500 hover:text-terracotta-700" data-testid="wizard-back-home">← Kembali ke beranda</Link>
        <ol className="mt-6 grid grid-cols-4 gap-2" data-testid="wizard-stepper">
          {STEP_TITLES.map((t, i) => (
            <li key={t} className={`border-t-2 pt-3 text-xs font-semibold uppercase tracking-wider sm:text-sm ${i <= step ? "border-terracotta-600 text-ink-900" : "border-paper-300 text-ink-400"}`}>
              <span className="mr-1 font-mono">{i < step ? <Check className="inline h-3 w-3" /> : `0${i + 1}`}</span>
              <span className="hidden sm:inline">{t}</span>
            </li>
          ))}
        </ol>
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="mb-8 font-display text-3xl font-bold tracking-tight md:text-4xl" data-testid="wizard-step-title">{STEP_TITLES[step]}</h1>
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                {step === 0 && <StepProduct products={products} product={product} form={form} set={set} />}
                {step === 1 && <StepCustomize c={c} setC={setC} />}
                {step === 2 && <StepCustomer cust={cust} setCust={setCust} acc={acc} setAcc={setAcc} me={me} />}
                {step === 3 && (
                  <div className="space-y-6" data-testid="wizard-review">
                    <div className="border border-paper-300 bg-white p-6">
                      <ReviewRow k="Produk" v={product?.name} />
                      <ReviewRow k="Ukuran / Cover / Kertas" v={[form.size, form.cover, form.paper].filter(Boolean).join(" · ")} />
                      <ReviewRow k="Jumlah" v={`${form.quantity} eksemplar`} />
                      <ReviewRow k="Judul" v={c.title} />
                      <ReviewRow k="Huruf" v={`${c.title_font} ${c.title_size}pt / ${c.body_font} ${c.body_size}pt`} />
                      <ReviewRow k="Foto" v={`${c.cover_photo ? 1 : 0} cover, ${c.inside_photos.length} isi`} />
                      <ReviewRow k="Naskah" v={c.manuscript_file ? c.manuscript_file.name : `${c.manuscript_text.length} karakter diketik`} />
                      <ReviewRow k="Pemesan" v={`${cust.name} · ${cust.phone}`} />
                      <ReviewRow k="Akun portal" v={me ? `Akun ${me.username}` : acc.use ? `Akun lama ${acc.username}` : "Akun baru dibuat otomatis"} />
                    </div>
                    <label className="flex items-start gap-3 text-sm text-ink-700">
                      <Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} data-testid="wizard-agree-checkbox" className="mt-0.5" />
                      Saya setuju membayar DP {price?.percent}% untuk memulai produksi dan melunasi sisanya sebelum pengiriman.
                    </label>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            <div className="mt-10 flex justify-between gap-3 border-t border-paper-300 pt-6">
              <Button variant="outline" className="h-12 rounded-none border-ink-900" disabled={step === 0} onClick={() => setStep((s) => s - 1)} data-testid="wizard-prev-btn">
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
              </Button>
              {step < 3 ? (
                <Button className="h-12 rounded-none bg-terracotta-600 px-8 hover:bg-terracotta-700" onClick={next} data-testid="wizard-next-btn">
                  Lanjut <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button className="h-12 rounded-none bg-terracotta-600 px-8 hover:bg-terracotta-700" onClick={submit} disabled={busy} data-testid="wizard-submit-btn">
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Buat Pesanan & Lanjut Bayar DP
                </Button>
              )}
            </div>
          </div>
          <aside className="lg:col-span-5">
            <div className="space-y-5 lg:sticky lg:top-24">
              <div className="border border-paper-300 bg-paper-100 px-6">
                <p className="eyebrow pt-5">Pratinjau langsung</p>
                <BookPreview c={c} productName={product?.name || "RaudhaPress"} />
              </div>
              {step === 1 && <PagePreview c={c} />}
              <PriceSummary price={price} quantity={form.quantity} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
