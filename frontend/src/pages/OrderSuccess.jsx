import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, CheckCircle2, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site/SiteHeader";
import { PaymentPanel } from "@/components/PaymentPanel";
import { WhatsAppButton } from "@/components/WhatsApp";
import { api, useSettings, rupiah, PAY_LABEL } from "@/lib/api";

const CopyField = ({ label, value, testid }) => (
  <div className="flex items-center justify-between gap-3 border border-paper-300 bg-white px-4 py-3">
    <div>
      <p className="text-xs text-ink-500">{label}</p>
      <p className="font-mono text-lg font-semibold" data-testid={testid}>{value}</p>
    </div>
    <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard?.writeText(value); toast.success("Disalin"); }} data-testid={`${testid}-copy`}>
      <Copy className="h-4 w-4" />
    </Button>
  </div>
);

export default function OrderSuccess() {
  const { num } = useParams();
  const s = useSettings();
  const qc = useQueryClient();
  const [saved] = useState(() => JSON.parse(sessionStorage.getItem(`rp_account_${num}`) || "null"));
  const { data: order } = useQuery({ queryKey: ["buyer-order", num], queryFn: () => api.get(`/buyer/orders/${num}`).then((r) => r.data) });
  const { data: me } = useQuery({ queryKey: ["buyer-me"], queryFn: () => api.get("/buyer/me").then((r) => r.data) });
  if (!order || !s) return <div className="min-h-screen bg-paper-50"><SiteHeader /></div>;
  const username = saved?.username || me?.buyer.username;
  const password = saved?.password || me?.buyer.first_order_number || num;
  const waText = `Assalamu'alaikum Admin ${s.store_name}, saya ${order.customer.name} baru saja membuat pesanan ${num} (${order.product.name}, ${order.quantity} eks). Status pembayaran: ${PAY_LABEL[order.payment_status]}. Mohon diproses, terima kasih.`;

  return (
    <div className="min-h-screen bg-paper-50" data-testid="order-success-page">
      <SiteHeader />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-7">
          <p className="flex items-center gap-2 text-sm font-semibold text-sage-700"><CheckCircle2 className="h-5 w-5" /> Pesanan berhasil dibuat</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">Nomor pesanan <span className="font-mono text-terracotta-700" data-testid="success-order-number">{num}</span></h1>
          <p className="mt-3 text-ink-600">{order.product.name} · {order.quantity} eksemplar · Total {rupiah(order.pricing.total)}</p>
          <div className="mt-8 border border-terracotta-200 bg-terracotta-50 p-6" data-testid="success-account-box">
            <p className="flex items-center gap-2 font-semibold text-terracotta-800"><KeyRound className="h-4 w-4" />
              {saved?.is_new === false ? "Pesanan ditambahkan ke akun Anda" : "Akun portal pembeli Anda sudah dibuat otomatis"}
            </p>
            <p className="mt-1 text-sm text-ink-600">Simpan data ini untuk masuk ke Portal Pembeli dan memantau progres cetak.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <CopyField label="Username" value={username || "-"} testid="success-username" />
              <CopyField label="Password (nomor pesanan)" value={password} testid="success-password" />
            </div>
            <p className="mt-3 text-xs text-ink-500">Tip: Anda juga bisa masuk memakai username ini + nomor pesanan Anda yang mana pun.</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="h-12 rounded-none bg-ink-900 hover:bg-ink-800" data-testid="success-portal-btn">
              <Link to={`/pembeli/pesanan/${num}`}>Lihat Progres di Portal Pembeli</Link>
            </Button>
            <WhatsAppButton phone={s.whatsapp_number} text={waText} label="Konfirmasi ke Admin" testid="success-wa-btn" className="h-12" />
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="border border-paper-300 bg-white p-6">
            <h2 className="mb-5 text-lg font-semibold">Pembayaran</h2>
            <PaymentPanel order={order} onUpdated={(o) => { qc.setQueryData(["buyer-order", num], o); qc.invalidateQueries({ queryKey: ["buyer-me"] }); }} />
          </div>
        </div>
      </div>
    </div>
  );
}
