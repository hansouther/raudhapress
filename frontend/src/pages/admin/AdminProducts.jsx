import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageTitle } from "@/components/PortalShell";
import { FileDrop } from "@/components/FileDrop";
import { AdminShell } from "@/pages/admin/AdminShell";
import { api, errMsg, rupiah, fileUrl, useSettings } from "@/lib/api";

const EMPTY = { name: "", category: "Buku", description: "", image_url: "", base_price: 10000, dp_percent: 50, min_qty: 1, estimate_days: 14,
  size_options: [], cover_options: [], paper_options: [], features: [], active: true };

const OptionsEditor = ({ label, value, onChange, testid }) => (
  <div>
    <Label className="mb-2 block">{label}</Label>
    <div className="space-y-2">
      {value.map((o, i) => (
        <div key={i} className="flex gap-2">
          <Input value={o.label} placeholder="Nama pilihan" className="rounded-none" data-testid={`${testid}-label-${i}`}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
          <Input type="number" value={o.extra} placeholder="+harga" className="w-32 rounded-none font-mono" data-testid={`${testid}-extra-${i}`}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, extra: Number(e.target.value) || 0 } : x)))} />
          <Button type="button" variant="ghost" size="icon" onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="rounded-none" onClick={() => onChange([...value, { label: "", extra: 0 }])} data-testid={`${testid}-add`}>
        <Plus className="mr-1 h-3 w-3" /> Tambah pilihan
      </Button>
    </div>
  </div>
);

const Num = ({ label, value, onChange, testid }) => (
  <div>
    <Label className="mb-2 block">{label}</Label>
    <Input type="number" value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} className="rounded-none font-mono" data-testid={testid} />
  </div>
);

const ProductForm = ({ initial, onDone }) => {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (p) => setF((x) => ({ ...x, ...p }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...f, features: f.features.filter(Boolean),
      size_options: f.size_options.filter((o) => o.label), cover_options: f.cover_options.filter((o) => o.label), paper_options: f.paper_options.filter((o) => o.label) };
    try {
      if (f.id) await api.put(`/admin/products/${f.id}`, body); else await api.post("/admin/products", body);
      toast.success("Produk disimpan");
      onDone();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-5" data-testid="product-form">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label className="mb-2 block">Nama produk</Label><Input value={f.name} onChange={(e) => set({ name: e.target.value })} className="rounded-none" required data-testid="product-name-input" /></div>
        <div><Label className="mb-2 block">Kategori</Label><Input value={f.category} onChange={(e) => set({ category: e.target.value })} className="rounded-none" data-testid="product-category-input" /></div>
      </div>
      <div><Label className="mb-2 block">Deskripsi</Label><Textarea value={f.description} onChange={(e) => set({ description: e.target.value })} className="rounded-none" data-testid="product-description-input" /></div>
      <div className="grid gap-4 sm:grid-cols-4">
        <Num label="Harga dasar / eks" value={f.base_price} onChange={(v) => set({ base_price: v })} testid="product-price-input" />
        <Num label="DP (%)" value={f.dp_percent} onChange={(v) => set({ dp_percent: v })} testid="product-dp-input" />
        <Num label="Min. pesan" value={f.min_qty} onChange={(v) => set({ min_qty: v })} testid="product-minqty-input" />
        <Num label="Estimasi (hari)" value={f.estimate_days} onChange={(v) => set({ estimate_days: v })} testid="product-days-input" />
      </div>
      <FileDrop label="Gambar produk" accept="image/*" value={f.image_url ? { url: f.image_url, name: "gambar.jpg" } : null} onChange={(v) => set({ image_url: v?.url || "" })} testid="product-image" />
      <OptionsEditor label="Pilihan ukuran" value={f.size_options} onChange={(v) => set({ size_options: v })} testid="product-size" />
      <OptionsEditor label="Pilihan cover" value={f.cover_options} onChange={(v) => set({ cover_options: v })} testid="product-cover" />
      <OptionsEditor label="Pilihan kertas" value={f.paper_options} onChange={(v) => set({ paper_options: v })} testid="product-paper" />
      <label className="flex items-center gap-3 text-sm"><Switch checked={f.active} onCheckedChange={(v) => set({ active: v })} data-testid="product-active-switch" /> Tampilkan di website</label>
      <Button type="submit" disabled={busy} className="w-full rounded-none bg-terracotta-600 hover:bg-terracotta-700" data-testid="product-save-btn">Simpan Produk</Button>
    </form>
  );
};

export default function AdminProducts() {
  const qc = useQueryClient();
  const s = useSettings();
  const { data = [] } = useQuery({ queryKey: ["admin-products"], queryFn: () => api.get("/admin/products").then((r) => r.data) });
  const [editing, setEditing] = useState(null);
  const done = () => { setEditing(null); qc.invalidateQueries({ queryKey: ["admin-products"] }); qc.invalidateQueries({ queryKey: ["products"] }); };
  const del = async (p) => {
    if (!window.confirm(`Hapus produk ${p.name}?`)) return;
    await api.delete(`/admin/products/${p.id}`);
    done();
  };
  return (
    <AdminShell>
      <PageTitle eyebrow="Katalog" title="Produk"
        action={<Button onClick={() => setEditing({ ...EMPTY, dp_percent: s?.default_dp_percent || 50 })} className="rounded-none bg-terracotta-600 hover:bg-terracotta-700" data-testid="add-product-btn"><Plus className="mr-2 h-4 w-4" /> Tambah Produk</Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="admin-products-list">
        {data.map((p) => (
          <div key={p.id} className="flex flex-col border border-paper-300 bg-white" data-testid={`admin-product-${p.id}`}>
            {p.image_url && <img src={fileUrl(p.image_url)} alt="" className="aspect-[16/9] w-full object-cover" />}
            <div className="flex-1 p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{p.name}</h3>
                {!p.active && <span className="bg-paper-200 px-2 py-0.5 text-xs">Disembunyikan</span>}
              </div>
              <p className="mt-1 text-sm text-ink-500">{rupiah(p.base_price)}/eks · DP {p.dp_percent}% · min. {p.min_qty}</p>
            </div>
            <div className="flex border-t border-paper-200">
              <Button variant="ghost" className="flex-1 rounded-none" onClick={() => setEditing(p)} data-testid={`edit-product-${p.id}`}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
              <Button variant="ghost" className="flex-1 rounded-none text-destructive" onClick={() => del(p)} data-testid={`delete-product-${p.id}`}><Trash2 className="mr-2 h-4 w-4" /> Hapus</Button>
            </div>
          </div>
        ))}
      </div>
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-none bg-white">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit Produk" : "Tambah Produk"}</DialogTitle></DialogHeader>
          {editing && <ProductForm initial={editing} onDone={done} />}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
