import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PageTitle, Panel } from "@/components/PortalShell";
import { OrderTimeline } from "@/components/OrderTimeline";
import { OrderSpecs } from "@/components/OrderSpecs";
import { WhatsAppButton } from "@/components/WhatsApp";
import { AdminShell } from "@/pages/admin/AdminShell";
import { PayBadge } from "@/pages/buyer/BuyerHome";
import { api, errMsg, rupiah, useSettings, STAGES, portalUrl, fmtDate, bankText } from "@/lib/api";
import { ProofList } from "@/components/ProofList";

const waTemplates = (o, s, note) => {
  const login = `Pantau progres di ${portalUrl()} (username: ${o.buyer_username}, password: nomor pesanan ${o.order_number}).`;
  const sign = `Terima kasih - ${s.store_name}`;
  return [
    { key: "progress", label: "Kirim Update Progres", text: `Assalamu'alaikum ${o.customer.name}, pesanan ${o.order_number} (${o.customization.title}) saat ini berada di tahap *${o.stage_label}*.${note ? ` ${note}` : ""} ${login} ${sign}` },
    { key: "dp", label: "Ingatkan Pembayaran DP", text: `Assalamu'alaikum ${o.customer.name}, pesanan ${o.order_number} menunggu pembayaran DP sebesar ${rupiah(o.pricing.dp_amount)} agar dapat segera kami proses. ${login} ${sign}` },
    { key: "lunas", label: "Tagih Pelunasan", text: `Assalamu'alaikum ${o.customer.name}, pesanan ${o.order_number} sudah sampai tahap *${o.stage_label}*. Sisa pembayaran pelunasan sebesar ${rupiah(o.pricing.remaining)}. Silakan lunasi melalui portal pembeli${bankText(s) ? ` atau transfer ke ${bankText(s)} lalu unggah bukti transfer di portal` : ""}. ${login} ${sign}` },
    { key: "account", label: "Kirim Info Akun Portal", text: `Assalamu'alaikum ${o.customer.name}, berikut akun portal pembeli ${s.store_name} Anda: username *${o.buyer_username}*, password *${o.order_number}*. Login di ${portalUrl()} ${sign}` },
  ];
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const s = useSettings();
  const { data: o } = useQuery({ queryKey: ["admin-order", id], queryFn: () => api.get(`/admin/orders/${id}`).then((r) => r.data) });
  const [stage, setStage] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => { if (o) setStage(o.stage); }, [o]);

  const save = (data) => { qc.setQueryData(["admin-order", id], data); qc.invalidateQueries({ queryKey: ["admin-orders"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); };
  const run = async (fn, msg) => { try { save((await fn()).data); toast.success(msg); } catch (e) { toast.error(errMsg(e)); } };
  const updateStage = () => run(() => api.patch(`/admin/orders/${id}/stage`, { stage, note }), "Progres diperbarui").then(() => setNote(""));
  const markPaid = (phase) => run(() => api.patch(`/admin/orders/${id}/payment`, { phase, note: "Transfer manual dikonfirmasi admin" }), "Pembayaran dikonfirmasi");
  const review = (pid, action, note) => run(() => api.patch(`/admin/orders/${id}/proofs/${pid}`, { action, note }), action === "approve" ? "Bukti diterima, pembayaran dicatat" : "Bukti ditolak");
  const remove = async () => {
    try {
      await api.delete(`/admin/orders/${id}`);
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-orders"] }), qc.invalidateQueries({ queryKey: ["admin-stats"] }), qc.invalidateQueries({ queryKey: ["admin-buyers"] })]);
      toast.success("Pesanan dihapus");
      navigate("/admin/pesanan");
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (!o || !s) return <AdminShell><p className="text-ink-500">Memuat...</p></AdminShell>;
  const templates = waTemplates(o, s, note);
  return (
    <AdminShell>
      <Link to="/admin/pesanan" className="text-sm text-ink-500 hover:text-terracotta-700" data-testid="admin-back-orders">← Semua pesanan</Link>
      <div className="mt-4" data-testid="admin-order-detail">
        <PageTitle eyebrow={`Pesanan ${o.order_number} · ${fmtDate(o.created_at)}`} title={o.customization.title} action={<PayBadge status={o.payment_status} />} />
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-5">
            <Panel title="Pembeli" testid="admin-customer-panel">
              <p className="font-semibold">{o.customer.name}</p>
              <p className="text-sm text-ink-600">+{o.customer.phone} {o.customer.email && `· ${o.customer.email}`}</p>
              <p className="mt-2 text-sm text-ink-600">{o.customer.address}</p>
              <p className="mt-3 text-xs text-ink-500">Akun portal: <span className="font-mono font-semibold text-ink-800" data-testid="admin-order-username">{o.buyer_username}</span></p>
              <div className="mt-5 grid gap-2" data-testid="admin-wa-actions">
                {templates.map((t) => (
                  <WhatsAppButton key={t.key} phone={o.customer.phone} text={t.text} label={t.label} variant="outline" testid={`admin-wa-${t.key}-btn`} className="justify-start" />
                ))}
              </div>
            </Panel>
            <Panel title="Update Progres" testid="admin-stage-panel">
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger className="h-11 rounded-none bg-paper-50" data-testid="admin-stage-select"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-white">
                  {STAGES.map((st) => <SelectItem key={st.key} value={st.key} data-testid={`admin-stage-option-${st.key}`}>{st.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan progres (tampil di portal pembeli & pesan WA)"
                className="mt-3 rounded-none bg-paper-50" data-testid="admin-stage-note" />
              <Button onClick={updateStage} className="mt-3 w-full rounded-none bg-ink-900 hover:bg-ink-800" data-testid="admin-stage-save-btn">Simpan Progres</Button>
              <div className="mt-8"><OrderTimeline order={o} /></div>
            </Panel>
          </div>
          <div className="space-y-6 xl:col-span-7">
            <Panel title="Pembayaran" testid="admin-payment-panel">
              <div className="grid gap-3 sm:grid-cols-2">
                {[["dp", `DP ${o.pricing.dp_percent}%`], ["pelunasan", "Pelunasan"]].map(([ph, label]) => {
                  const p = o.payments[ph];
                  return (
                    <div key={ph} className="border border-paper-300 p-4" data-testid={`admin-payment-${ph}`}>
                      <p className="text-xs text-ink-500">{label}</p>
                      <p className="font-mono text-lg font-semibold">{rupiah(p.amount)}</p>
                      {p.status === "paid" ? (
                        <p className="mt-2 flex items-center gap-1 text-xs text-sage-700"><CheckCircle2 className="h-3 w-3" /> Lunas · {p.method} · {fmtDate(p.paid_at)}</p>
                      ) : (
                        <Button size="sm" variant="outline" className="mt-2 rounded-none" onClick={() => markPaid(ph)} disabled={ph === "pelunasan" && o.payments.dp.status !== "paid"}
                          data-testid={`admin-mark-${ph}-paid-btn`}>Tandai sudah dibayar</Button>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-sm">Total: <b className="font-mono">{rupiah(o.pricing.total)}</b></p>
              {o.payment_proofs.length > 0 && (
                <div className="mt-6" data-testid="admin-proofs">
                  <p className="eyebrow mb-3">Bukti pembayaran dari pembeli {o.pending_proofs > 0 && `(${o.pending_proofs} menunggu verifikasi)`}</p>
                  <ProofList proofs={o.payment_proofs} onReview={review} />
                </div>
              )}
            </Panel>
            <Panel title="Detail Kustomisasi"><OrderSpecs order={o} /></Panel>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="rounded-none text-destructive" data-testid="admin-delete-order-btn"><Trash2 className="mr-2 h-4 w-4" /> Hapus pesanan</Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-white">
                <AlertDialogHeader>
                  <AlertDialogTitle>Hapus pesanan {o.order_number}?</AlertDialogTitle>
                  <AlertDialogDescription>Tindakan ini tidak bisa dibatalkan.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel data-testid="admin-delete-cancel">Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={remove} className="bg-destructive" data-testid="admin-delete-confirm">Hapus</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
