import { rupiah } from "@/lib/api";

export const calcPrice = (product, form) => {
  if (!product) return null;
  const extra = (opts, label) => opts.find((o) => o.label === label)?.extra || 0;
  const unit = product.base_price + extra(product.size_options, form.size) + extra(product.cover_options, form.cover) + extra(product.paper_options, form.paper);
  const total = unit * (Number(form.quantity) || 0);
  const dp = Math.round((total * product.dp_percent) / 100);
  return { unit, total, dp, remaining: total - dp, percent: product.dp_percent };
};

export const PriceSummary = ({ price, quantity }) =>
  price && (
    <div className="border border-paper-300 bg-white p-5" data-testid="price-summary">
      <div className="flex justify-between text-sm text-ink-600"><span>Harga satuan</span><span className="font-mono">{rupiah(price.unit)}</span></div>
      <div className="mt-1 flex justify-between text-sm text-ink-600"><span>Jumlah</span><span className="font-mono">× {quantity}</span></div>
      <div className="mt-3 flex justify-between border-t border-paper-200 pt-3 font-semibold"><span>Total</span><span className="font-mono" data-testid="price-total">{rupiah(price.total)}</span></div>
      <div className="mt-3 flex items-center justify-between bg-terracotta-50 px-3 py-2 text-terracotta-800">
        <span className="text-sm font-semibold">DP {price.percent}% dibayar sekarang</span>
        <span className="font-mono font-bold" data-testid="price-dp">{rupiah(price.dp)}</span>
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-500"><span>Pelunasan menyusul</span><span className="font-mono">{rupiah(price.remaining)}</span></div>
    </div>
  );
