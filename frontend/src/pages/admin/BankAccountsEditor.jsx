import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileDrop } from "@/components/FileDrop";
import { BANK_PRESETS, fileUrl } from "@/lib/api";

const newId = () => Math.random().toString(36).slice(2, 10);

const Row = ({ acc, onChange, onRemove, i }) => {
  const preset = BANK_PRESETS.find((b) => b.bank === acc.bank);
  return (
    <div className="space-y-3 border border-paper-300 bg-paper-50 p-4" data-testid={`bank-row-${i}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-16 shrink-0 place-items-center border bg-white p-1">
          {acc.logo && <img src={fileUrl(acc.logo)} alt="" className="max-h-full max-w-full object-contain" />}
        </span>
        <Select value={preset ? acc.bank : "lainnya"} onValueChange={(v) => {
          const p = BANK_PRESETS.find((b) => b.bank === v);
          onChange(p ? { bank: p.bank, logo: p.logo } : { bank: "", logo: "" });
        }}>
          <SelectTrigger className="h-10 flex-1 rounded-none bg-white" data-testid={`bank-preset-${i}`}><SelectValue /></SelectTrigger>
          <SelectContent className="bg-white">
            {BANK_PRESETS.map((b) => <SelectItem key={b.bank} value={b.bank} data-testid={`bank-preset-${i}-${b.bank.toLowerCase()}`}>{b.bank}</SelectItem>)}
            <SelectItem value="lainnya">Bank / e-wallet lain</SelectItem>
          </SelectContent>
        </Select>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} data-testid={`bank-remove-${i}`}><X className="h-4 w-4" /></Button>
      </div>
      {!preset && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Input value={acc.bank} onChange={(e) => onChange({ bank: e.target.value })} placeholder="Nama bank" className="rounded-none bg-white" data-testid={`bank-name-${i}`} />
          <FileDrop label="" hint="Logo bank (PNG/JPG)" accept="image/*" value={acc.logo ? { url: acc.logo, name: "logo.png" } : null}
            onChange={(v) => onChange({ logo: v?.url || "" })} testid={`bank-logo-${i}`} />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input value={acc.account_number} onChange={(e) => onChange({ account_number: e.target.value })} placeholder="Nomor rekening / nomor HP" className="rounded-none bg-white font-mono" data-testid={`bank-number-input-${i}`} />
        <Input value={acc.account_name} onChange={(e) => onChange({ account_name: e.target.value })} placeholder="Atas nama" className="rounded-none bg-white" data-testid={`bank-holder-input-${i}`} />
      </div>
    </div>
  );
};

export const BankAccountsEditor = ({ value, onChange }) => (
  <div className="space-y-3" data-testid="bank-accounts-editor">
    {value.map((acc, i) => (
      <Row key={acc.id} acc={acc} i={i} onRemove={() => onChange(value.filter((_, j) => j !== i))}
        onChange={(p) => onChange(value.map((x, j) => (j === i ? { ...x, ...p } : x)))} />
    ))}
    <Button type="button" variant="outline" size="sm" className="rounded-none" data-testid="bank-add-btn"
      onClick={() => onChange([...value, { id: newId(), bank: "BCA", logo: "/images/payment/bca.png", account_number: "", account_name: "" }])}>
      <Plus className="mr-1 h-3 w-3" /> Tambah rekening
    </Button>
  </div>
);
