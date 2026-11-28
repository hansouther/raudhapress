import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageTitle, Panel } from "@/components/PortalShell";
import { OrderTimeline } from "@/components/OrderTimeline";
import { OrderSpecs } from "@/components/OrderSpecs";
import { PaymentPanel } from "@/components/PaymentPanel";
import { WhatsAppButton } from "@/components/WhatsApp";
import { BuyerShell } from "@/pages/buyer/BuyerShell";
import { PayBadge } from "@/pages/buyer/BuyerHome";
import { api, useSettings, rupiah, PAY_LABEL } from "@/lib/api";

export default function BuyerOrder() {
  const { num } = useParams();
  const s = useSettings();
  const qc = useQueryClient();
  const { data: me } = useQuery({ queryKey: ["buyer-me"], queryFn: () => api.get("/buyer/me").then((r) => r.data) });
  const { data: order } = useQuery({ queryKey: ["buyer-order", num], queryFn: () => api.get(`/buyer/orders/${num}`).then((r) => r.data) });
  const update = (o) => { qc.setQueryData(["buyer-order", num], o); qc.invalidateQueries({ queryKey: ["buyer-me"] }); };

  const askProgress = order && s && `Assalamu'alaikum Admin ${s.store_name}, saya ${order.customer.name} dengan nomor pesanan ${num}. Saya ingin menanyakan progres pesanan saya (status saat ini: ${order.stage_label}, pembayaran: ${PAY_LABEL[order.payment_status]}).`;
  const confirmPay = order && s && `Assalamu'alaikum Admin ${s.store_name}, saya ${order.customer.name} ingin konfirmasi pembayaran untuk pesanan ${num}. Sisa tagihan: ${rupiah(order.payment_status === "lunas" ? 0 : order.payment_status === "dp" ? order.pricing.remaining : order.pricing.dp_amount)}.`;

  return (
    <BuyerShell me={me?.buyer}>
      <Link to="/pembeli" className="text-sm text-ink-500 hover:text-terracotta-700" data-testid="buyer-back-orders">← Semua pesanan</Link>
      {order && (
        <div data-testid="buyer-order-detail">
          <div className="mt-4">
            <PageTitle eyebrow={`Pesanan ${order.order_number}`} title={order.customization.title} action={<PayBadge status={order.payment_status} />} />
          </div>
          <div className="grid gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-5">
              <Panel title="Progres Pesanan" testid="buyer-progress-panel">
                <p className="mb-6 text-sm text-ink-600">Perkiraan pengerjaan ±{order.product.estimate_days} hari kerja setelah DP diterima.</p>
                <OrderTimeline order={order} />
              </Panel>
              <Panel title="Tindak lanjut via WhatsApp">
                <div className="flex flex-col gap-3">
                  <WhatsAppButton phone={s?.whatsapp_number} text={askProgress} label="Tanya Progres ke Admin" testid="buyer-wa-progress-btn" />
                  <WhatsAppButton phone={s?.whatsapp_number} text={confirmPay} label="Konfirmasi Pembayaran" variant="outline" testid="buyer-wa-payment-btn" />
                </div>
              </Panel>
            </div>
            <div className="space-y-6 xl:col-span-7">
              <Panel title="Pembayaran"><PaymentPanel order={order} onUpdated={update} /></Panel>
              <Panel title="Detail Kustomisasi"><OrderSpecs order={order} /></Panel>
            </div>
          </div>
        </div>
      )}
    </BuyerShell>
  );
}
