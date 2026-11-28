import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { rupiah, fileUrl } from "@/lib/api";

const OptionGroup = ({ label, options, value, onChange, testid }) =>
  options?.length > 0 && (
    <div>
      <Label className="mb-2 block">{label}</Label>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <button type="button" key={o.label} onClick={() => onChange(o.label)} data-testid={`${testid}-${o.label.replace(/\W+/g, "-").toLowerCase()}`}
            className={`flex items-center justify-between border px-4 py-3 text-left text-sm transition-colors duration-200 ${value === o.label ? "border-terracotta-600 bg-terracotta-50 text-terracotta-800" : "border-paper-300 bg-paper-50 hover:border-ink-400"}`}>
            <span className="font-medium">{o.label}</span>
            <span className="font-mono text-xs">{o.extra ? `+${rupiah(o.extra)}` : "termasuk"}</span>
          </button>
        ))}
      </div>
    </div>
  );

export const StepProduct = ({ products, product, form, set }) => (
  <div className="space-y-8">
    <div>
      <Label className="mb-2 block">Jenis buku</Label>
      <div className="grid gap-3">
        {products.map((p) => (
          <button type="button" key={p.id} onClick={() => set({ product_id: p.id, quantity: p.min_qty, size: p.size_options[0]?.label || "", cover: p.cover_options[0]?.label || "", paper: p.paper_options[0]?.label || "" })}
            data-testid={`wizard-product-${p.id}`}
            className={`flex items-center gap-4 border p-3 text-left transition-colors duration-200 ${form.product_id === p.id ? "border-terracotta-600 bg-terracotta-50" : "border-paper-300 bg-white hover:border-ink-400"}`}>
            {p.image_url && <img src={fileUrl(p.image_url)} alt="" className="h-14 w-14 object-cover" />}
            <div className="flex-1">
              <p className="font-semibold">{p.name}</p>
              <p className="text-xs text-ink-500">{rupiah(p.base_price)}/eks · DP {p.dp_percent}% · min. {p.min_qty} eks · ±{p.estimate_days} hari</p>
            </div>
          </button>
        ))}
      </div>
    </div>
    {product && (
      <>
        <OptionGroup label="Ukuran" options={product.size_options} value={form.size} onChange={(v) => set({ size: v })} testid="opt-size" />
        <OptionGroup label="Cover" options={product.cover_options} value={form.cover} onChange={(v) => set({ cover: v })} testid="opt-cover" />
        <OptionGroup label="Kertas isi" options={product.paper_options} value={form.paper} onChange={(v) => set({ paper: v })} testid="opt-paper" />
        <div className="max-w-xs">
          <Label htmlFor="qty" className="mb-2 block">Jumlah eksemplar (min. {product.min_qty})</Label>
          <Input id="qty" type="number" min={product.min_qty} value={form.quantity} className="field h-12 rounded-none font-mono"
            onChange={(e) => set({ quantity: e.target.value.replace(/\D/g, "") })}
            onBlur={() => {
              if ((Number(form.quantity) || 0) < product.min_qty) toast.info(`Jumlah disesuaikan ke minimal ${product.min_qty} eksemplar`);
              set({ quantity: Math.max(product.min_qty, Number(form.quantity) || 0) });
            }} data-testid="wizard-quantity-input" />
        </div>
      </>
    )}
  </div>
);
