import { useEffect, useState } from "react";
import { Copy, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileDrop } from "@/components/FileDrop";
import { api, errMsg, rupiah, useSettings } from "@/lib/api";

export const phaseChoices = (order) => {
  const pr = order.pricing;
  if (order.payments.dp.status !== "paid") {
    const list = [{ phase: "dp", label: `DP ${pr.dp_percent}%`, amount: pr.dp_amount }];
    if (pr.remaining > 0) list.push({ phase: "full", label: "Lunas sekaligus", amount: pr.total });
    return list;
  }
  return order.payments.pelunasan.status !== "paid" ? [{ phase: "pelunasan", label: "Pelunasan", amount: pr.remaining }] : [];
};

export const BankCard = ({ acc, selected, onSelect }) => (
  <button type="button" onClick={onSelect} data-testid={`bank-account-${acc.id}`}
    className={`flex w-full items-center gap-4 border p-4 text-left transition-colors duration-200 ${selected ? "border-terracotta-600 bg-terracotta-50" : "border-paper-300 bg-white hover:border-ink-400"}`}>
    <span className="grid h-12 w-20 shrink-0 place-items-center border border-paper-200 bg-white p-1.5">
      {acc.logo ? <img src={acc.logo} alt={acc.bank} className="max-h-full max-w-full object-contain" /> : <span className="text-xs font-bold">{acc.bank}</span>}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-xs text-ink-500">{acc.bank}</span>
      <span className="block font-mono text-base font-semibold tracking-wide" data-testid={`bank-number-${acc.id}`}>{acc.account_number}</span>
      <span className="block truncate text-xs text-ink-600">a.n. {acc.account_name}</span>
    </span>
    <span role="button" tabIndex={0} className="p-2 text-ink-500 hover:text-terracotta-700" data-testid={`bank-copy-${acc.id}`}
      onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(acc.account_number); toast.success("Nomor rekening disalin"); }}>
      <Copy className="h-4 w-4" />
    </span>
  </button>
);

export const ProofForm = ({ order, method, onUpdated }) => {
  const s = useSettings();
  const choices = phaseChoices(order);
  const [phase, setPhase] = useState(choices[0]?.phase);
  const [bankId, setBankId] = useState(s?.bank_accounts?.[0]?.id || "");
  const [file, setFile] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const group = (ph) => (ph === "pelunasan" ? ["pelunasan"] : ["dp", "full"]);
  const pending = order.payment_proofs.find((p) => p.status === "pending" && group(phase).includes(p.phase));
  useEffect(() => {
    if (!bankId && s?.bank_accounts?.length) setBankId(s.bank_accounts[0].id);
  }, [s, bankId]);
  useEffect(() => {
    if (!choices.some((c) => c.phase === phase)) setPhase(choices[0]?.phase);
  }, [choices, phase]);

  const submit = async () => {
    if (method === "transfer" && !bankId) return toast.error("Pilih rekening tujuan");
    if (!file) return toast.error("Unggah screenshot bukti pembayaran");
    setBusy(true);
    try {
      const { data } = await api.post(`/buyer/orders/${order.order_number}/proofs`, { phase, method, bank_account_id: bankId, file, note });
      onUpdated(data);
      setFile(null);
      setNote("");
      toast.success("Bukti terkirim, menunggu verifikasi admin");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (!choices.length) return null;
  return (
    <div className="space-y-4" data-testid={`proof-form-${method}`}>
      <div className="grid gap-2 sm:grid-cols-2">
        {choices.map((c) => (
          <button type="button" key={c.phase} onClick={() => setPhase(c.phase)} data-testid={`proof-phase-${c.phase}`}
            className={`border px-4 py-3 text-left text-sm transition-colors duration-200 ${phase === c.phase ? "border-terracotta-600 bg-terracotta-50" : "border-paper-300 bg-white"}`}>
            <span className="block font-medium">{c.label}</span>
            <span className="font-mono text-base font-semibold">{rupiah(c.amount)}</span>
          </button>
        ))}
      </div>
      {method === "transfer" && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Transfer ke salah satu rekening:</p>
          {(s?.bank_accounts || []).map((a) => <BankCard key={a.id} acc={a} selected={bankId === a.id} onSelect={() => setBankId(a.id)} />)}
        </div>
      )}
      {pending ? (
        <p className="bg-paper-100 p-3 text-sm text-ink-700" data-testid="proof-pending-note">Bukti untuk tahap ini sudah dikirim dan sedang diverifikasi admin.</p>
      ) : (
        <>
          <FileDrop label={method === "transfer" ? "Screenshot bukti transfer" : "Screenshot bukti pembayaran Midtrans"} hint="JPG / PNG / PDF, maks. 20MB"
            accept="image/*,.pdf" value={file} onChange={setFile} testid={`proof-upload-${method}`} />
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan (mis. nama pengirim, tanggal transfer)"
            className="field rounded-none" data-testid={`proof-note-${method}`} />
          <Button onClick={submit} disabled={busy} className="h-11 w-full rounded-none bg-ink-900 hover:bg-ink-800" data-testid={`proof-submit-${method}`}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />} Kirim Bukti Pembayaran
          </Button>
        </>
      )}
    </div>
  );
};
