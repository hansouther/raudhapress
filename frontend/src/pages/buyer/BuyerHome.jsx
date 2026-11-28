import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, KeyRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/PortalShell";
import { ProgressBar } from "@/components/OrderTimeline";
import { BuyerShell } from "@/pages/buyer/BuyerShell";
import { api, rupiah, fmtDate, PAY_LABEL } from "@/lib/api";

export const PayBadge = ({ status }) => (
  <Badge className={`rounded-none ${status === "lunas" ? "bg-sage-600" : status === "dp" ? "bg-paper-700" : "bg-terracotta-600"} hover:opacity-90`} data-testid="payment-status-badge">
    {PAY_LABEL[status]}
  </Badge>
);

export default function BuyerHome() {
  const { data } = useQuery({ queryKey: ["buyer-me"], queryFn: () => api.get("/buyer/me").then((r) => r.data) });
  const me = data?.buyer;
  return (
    <BuyerShell me={me}>
      <PageTitle eyebrow="Portal Pembeli" title={`Halo, ${me?.name || ""}`}
        action={<Button asChild className="rounded-none bg-terracotta-600 hover:bg-terracotta-700" data-testid="buyer-new-order-btn"><Link to="/pesan">Pesan Buku Lagi</Link></Button>} />
      <Panel className="mb-8" testid="buyer-account-card">
        <div className="flex flex-wrap items-center gap-4">
          <KeyRound className="h-5 w-5 text-terracotta-600" />
          <p className="text-sm text-ink-700">
            Username: <b className="font-mono" data-testid="buyer-username">{me?.username}</b> · Password: nomor pesanan Anda yang mana pun
            (pesanan pertama: <b className="font-mono">{me?.first_order_number}</b>). Pesan lagi saat login agar pesanan baru masuk ke akun ini.
          </p>
        </div>
      </Panel>
      <div className="grid gap-5 md:grid-cols-2" data-testid="buyer-orders-list">
        {(data?.orders || []).map((o) => (
          <Link key={o.id} to={`/pembeli/pesanan/${o.order_number}`} data-testid={`buyer-order-card-${o.order_number}`}
            className="group border border-paper-300 bg-white p-6 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-sm text-terracotta-700">{o.order_number}</p>
                <h3 className="mt-1 text-lg font-semibold">{o.customization.title}</h3>
                <p className="text-sm text-ink-500">{o.product.name} · {o.quantity} eks</p>
              </div>
              <ArrowUpRight className="h-5 w-5 text-ink-400 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
            <div className="mt-6"><ProgressBar stage={o.stage} /></div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold">{o.stage_label}</span>
              <PayBadge status={o.payment_status} />
            </div>
            <p className="mt-3 text-xs text-ink-500">{fmtDate(o.created_at)} · Total {rupiah(o.pricing.total)}</p>
          </Link>
        ))}
      </div>
    </BuyerShell>
  );
}
