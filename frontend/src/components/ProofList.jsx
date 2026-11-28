import { useState } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fileUrl, fmtDate, rupiah } from "@/lib/api";

const STATUS = {
  pending: ["Menunggu verifikasi", "bg-paper-200 text-ink-800"],
  approved: ["Diterima", "bg-sage-100 text-sage-800"],
  rejected: ["Ditolak", "bg-terracotta-100 text-terracotta-800"],
  closed: ["Selesai", "bg-paper-100 text-ink-600"],
};
const PHASE = { dp: "DP", pelunasan: "Pelunasan", full: "Lunas sekaligus" };

const ProofItem = ({ p, onReview }) => {
  const [note, setNote] = useState("");
  const isImg = /\.(jpe?g|png|webp)$/i.test(p.file.name || "");
  const [label, cls] = STATUS[p.status];
  return (
    <div className="flex gap-4 border border-paper-300 bg-white p-4" data-testid={`proof-item-${p.id}`}>
      <a href={fileUrl(p.file.url)} target="_blank" rel="noreferrer" className="shrink-0" data-testid={`proof-file-${p.id}`}>
        {isImg ? <img src={fileUrl(p.file.url)} alt="bukti" className="h-24 w-20 border object-cover" />
          : <span className="grid h-24 w-20 place-items-center border bg-paper-50"><FileText className="h-6 w-6 text-terracotta-600" /></span>}
      </a>
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{PHASE[p.phase]} · <span className="font-mono">{rupiah(p.amount)}</span></span>
          <span className={`px-2 py-0.5 text-xs font-semibold ${cls}`} data-testid={`proof-status-${p.id}`}>{label}</span>
        </div>
        <p className="mt-1 text-xs text-ink-500">
          {p.method === "transfer" ? `Transfer ke ${p.bank?.bank} ${p.bank?.account_number}` : "Pembayaran Midtrans"} · {fmtDate(p.created_at)}
        </p>
        {p.note && <p className="mt-1 text-xs text-ink-700">Catatan: {p.note}</p>}
        {p.admin_note && <p className="mt-1 text-xs text-terracotta-800">Admin: {p.admin_note}</p>}
        {onReview && p.status === "pending" && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan (opsional, mis. alasan ditolak)" className="h-9 min-w-[180px] flex-1 rounded-none" data-testid={`proof-review-note-${p.id}`} />
            <Button size="sm" className="rounded-none bg-sage-600 hover:bg-sage-700" onClick={() => onReview(p.id, "approve", note)} data-testid={`proof-approve-${p.id}`}>Terima</Button>
            <Button size="sm" variant="outline" className="rounded-none border-terracotta-600 text-terracotta-700" onClick={() => onReview(p.id, "reject", note)} data-testid={`proof-reject-${p.id}`}>Tolak</Button>
          </div>
        )}
      </div>
    </div>
  );
};

export const ProofList = ({ proofs, onReview }) =>
  proofs?.length ? (
    <div className="space-y-3" data-testid="proof-list">
      {[...proofs].reverse().map((p) => <ProofItem key={p.id} p={p} onReview={onReview} />)}
    </div>
  ) : null;
