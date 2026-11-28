import { FileText, Image as ImageIcon } from "lucide-react";
import { fileUrl, rupiah } from "@/lib/api";

const Row = ({ k, v, style }) => (
  <div className="flex justify-between gap-4 border-b border-paper-200 py-2 text-sm last:border-0">
    <span className="text-ink-500">{k}</span>
    <span className="text-right font-medium text-ink-900" style={style}>{v || "-"}</span>
  </div>
);

export const OrderSpecs = ({ order }) => {
  const c = order.customization;
  return (
    <div className="space-y-6" data-testid="order-specs">
      <div>
        <p className="eyebrow mb-2">Spesifikasi</p>
        <Row k="Produk" v={order.product.name} />
        <Row k="Jumlah" v={`${order.quantity} eksemplar`} />
        <Row k="Ukuran" v={order.size} />
        <Row k="Cover" v={order.cover} />
        <Row k="Kertas" v={order.paper} />
        <Row k="Harga satuan" v={rupiah(order.pricing.unit_price)} />
      </div>
      <div>
        <p className="eyebrow mb-2">Kustomisasi Huruf & Tulisan</p>
        <Row k="Judul" v={c.title} style={{ fontFamily: c.title_font }} />
        <Row k="Subjudul" v={c.subtitle} />
        <Row k="Penulis" v={c.author} />
        <Row k="Huruf judul" v={`${c.title_font} · ${c.title_size}pt`} style={{ fontFamily: c.title_font }} />
        <Row k="Huruf isi" v={`${c.body_font} · ${c.body_size}pt`} style={{ fontFamily: c.body_font }} />
        <Row k="Warna" v={<span className="inline-flex gap-2"><i className="h-4 w-4 border" style={{ background: c.cover_color }} /><i className="h-4 w-4 border" style={{ background: c.text_color }} /></span>} />
      </div>
      <div>
        <p className="eyebrow mb-2">Foto</p>
        <div className="flex flex-wrap gap-2">
          {c.cover_photo && (
            <a href={fileUrl(c.cover_photo.url)} target="_blank" rel="noreferrer" className="relative" data-testid="spec-cover-photo">
              <img src={fileUrl(c.cover_photo.url)} alt="cover" className="h-24 w-20 border object-cover" />
              <span className="absolute bottom-0 left-0 bg-ink-900 px-1 text-[10px] text-white">Cover</span>
            </a>
          )}
          {c.inside_photos.map((f) => (
            <a key={f.url} href={fileUrl(f.url)} target="_blank" rel="noreferrer">
              <img src={fileUrl(f.url)} alt={f.name} className="h-24 w-20 border object-cover" />
            </a>
          ))}
          {!c.cover_photo && !c.inside_photos.length && (
            <p className="flex items-center gap-2 text-sm text-ink-500"><ImageIcon className="h-4 w-4" /> Tidak ada foto</p>
          )}
        </div>
      </div>
      <div>
        <p className="eyebrow mb-2">Naskah</p>
        {c.manuscript_file && (
          <a href={fileUrl(c.manuscript_file.url)} target="_blank" rel="noreferrer" data-testid="spec-manuscript-file"
            className="mb-3 inline-flex items-center gap-2 border border-paper-300 px-3 py-2 text-sm hover:border-terracotta-600">
            <FileText className="h-4 w-4 text-terracotta-600" /> {c.manuscript_file.name}
          </a>
        )}
        {c.manuscript_text && (
          <div className="max-h-64 overflow-auto whitespace-pre-line border border-paper-200 bg-paper-50 p-4 text-sm leading-relaxed"
            style={{ fontFamily: c.body_font }} data-testid="spec-manuscript-text">
            {c.manuscript_text}
          </div>
        )}
        {c.dedication && <Row k="Kata pengantar / persembahan" v={c.dedication} />}
        {c.notes && <Row k="Catatan" v={c.notes} />}
      </div>
    </div>
  );
};
