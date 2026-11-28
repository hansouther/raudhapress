import { useState } from "react";
import { CreditCard, Loader2, CheckCircle2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProofForm } from "@/components/ManualTransfer";
import { ProofList } from "@/components/ProofList";
import { api, errMsg, rupiah, useSettings } from "@/lib/api";

const loadSnap = (s) =>
  new Promise((resolve, reject) => {
    if (window.snap) return resolve(window.snap);
    const el = document.createElement("script");
    el.src = s.snap_url;
    el.setAttribute("data-client-key", s.midtrans_client_key);
    el.onload = () => resolve(window.snap);
    el.onerror = reject;
    document.body.appendChild(el);
  });

export const PaymentPanel = ({ order, onUpdated }) => {
  const s = useSettings();
  const [busy, setBusy] = useState("");
  const p = order.payments;
  const pr = order.pricing;

  const check = async () => {
    const { data } = await api.post(`/buyer/orders/${order.order_number}/check-payment`);
    onUpdated(data);
  };

  const pay = async (phase) => {
    setBusy(phase);
    try {
      const { data } = await api.post(`/buyer/orders/${order.order_number}/pay`, { phase });
      if (data.mode === "demo") {
        const res = await api.post(`/buyer/orders/${order.order_number}/demo-pay`, { phase });
        onUpdated(res.data);
        toast.success(`Pembayaran ${rupiah(data.amount)} berhasil (mode demo)`);
      } else {
        const snap = await loadSnap(s);
        snap.pay(data.token, {
          onSuccess: () => { toast.success("Pembayaran berhasil, memperbarui status..."); check(); },
          onPending: () => { toast.info("Pembayaran menunggu penyelesaian"); check(); },
          onError: () => toast.error("Pembayaran gagal"),
          onClose: () => check(),
        });
      }
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy("");
    }
  };

  const PayBtn = ({ phase, label, amount, outline }) => (
    <Button onClick={() => pay(phase)} disabled={!!busy || !s} data-testid={`pay-${phase}-btn`}
      variant={outline ? "outline" : "default"}
      className={`h-12 w-full justify-between rounded-none ${outline ? "border-ink-900" : "bg-terracotta-600 hover:bg-terracotta-700"}`}>
      <span className="flex items-center gap-2">
        {busy === phase ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}{label}
      </span>
      <span className="font-mono">{rupiah(amount)}</span>
    </Button>
  );

  return (
    <div className="space-y-4" data-testid="payment-panel">
      <div className="grid grid-cols-3 gap-px bg-paper-300 text-sm">
        {[["Total", pr.total], [`DP ${pr.dp_percent}%`, pr.dp_amount], ["Pelunasan", pr.remaining]].map(([k, v]) => (
          <div key={k} className="bg-white p-3">
            <p className="text-xs text-ink-500">{k}</p>
            <p className="font-mono font-semibold">{rupiah(v)}</p>
          </div>
        ))}
      </div>
      {order.payment_status !== "lunas" && (
        <Tabs defaultValue="midtrans" className="w-full">
          <TabsList className="grid h-auto w-full grid-cols-2 rounded-none bg-paper-100 p-1">
            <TabsTrigger value="midtrans" className="rounded-none py-2" data-testid="pay-tab-midtrans">Bayar Online (Midtrans)</TabsTrigger>
            <TabsTrigger value="transfer" className="rounded-none py-2" data-testid="pay-tab-transfer">Transfer Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="midtrans" className="space-y-4 pt-3">
            {order.pending_proofs > 0 && (
              <p className="border-l-2 border-terracotta-600 bg-terracotta-50 p-3 text-xs text-terracotta-800" data-testid="pending-proof-warning">
                Anda sudah mengirim bukti pembayaran yang sedang diverifikasi admin. Tidak perlu membayar lagi kecuali bukti ditolak.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {["midtrans", "qris", "gopay", "dana", "bca", "bni", "bri", "mandiri"].map((l) => (
                <img key={l} src={`/images/payment/${l}.png`} alt={l} className="h-5 w-auto object-contain" />
              ))}
            </div>
            {p.dp.status !== "paid" ? (
              <div className="space-y-2">
                <PayBtn phase="dp" label={`Bayar DP ${pr.dp_percent}%`} amount={pr.dp_amount} />
                {pr.remaining > 0 && <PayBtn phase="full" label="Bayar Lunas Sekaligus" amount={pr.total} outline />}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm text-sage-700"><CheckCircle2 className="h-4 w-4" /> DP sudah diterima</p>
                <PayBtn phase="pelunasan" label="Bayar Pelunasan" amount={pr.remaining} />
              </div>
            )}
            {s?.payment_demo && (
              <p className="text-xs text-ink-500" data-testid="payment-demo-note">
                Mode demo aktif: pembayaran disimulasikan karena kunci Midtrans belum diisi.
              </p>
            )}
            {!s?.payment_demo && order.last_tx && (
              <Button variant="ghost" size="sm" onClick={check} data-testid="check-payment-btn" className="rounded-none">
                <RefreshCw className="mr-2 h-3 w-3" /> Cek status pembayaran
              </Button>
            )}
            <details className="border-t border-paper-200 pt-3">
              <summary className="cursor-pointer text-sm font-medium text-ink-700" data-testid="midtrans-proof-toggle">Sudah bayar via Midtrans tapi status belum berubah? Kirim bukti</summary>
              <div className="pt-4"><ProofForm order={order} method="midtrans" onUpdated={onUpdated} /></div>
            </details>
          </TabsContent>
          <TabsContent value="transfer" className="pt-3">
            <ProofForm order={order} method="transfer" onUpdated={onUpdated} />
          </TabsContent>
        </Tabs>
      )}
      {order.payment_status === "lunas" && (
        <p className="flex items-center gap-2 bg-sage-50 p-4 text-sm font-semibold text-sage-700" data-testid="payment-paid-badge">
          <CheckCircle2 className="h-5 w-5" /> Pesanan sudah lunas. Terima kasih!
        </p>
      )}
      {order.payment_proofs?.length > 0 && (
        <div>
          <p className="eyebrow mb-2">Riwayat bukti pembayaran</p>
          <ProofList proofs={order.payment_proofs} />
        </div>
      )}
    </div>
  );
};
