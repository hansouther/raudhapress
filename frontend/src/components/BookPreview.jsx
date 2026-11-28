import { fileUrl } from "@/lib/api";

export const BookPreview = ({ c, productName }) => {
  const cover = c.cover_photo?.url;
  return (
    <div className="flex justify-center py-6" data-testid="book-preview">
      <div className="book-shadow relative aspect-[3/4] w-full max-w-[280px] overflow-hidden"
        style={{ backgroundColor: c.cover_color }}>
        {cover && <img src={fileUrl(cover)} alt="Cover" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-ink-900/10 to-transparent" />
        <span className="absolute inset-y-0 left-0 w-3 bg-black/25" />
        <div className="relative flex h-full flex-col justify-between p-7" style={{ color: c.text_color }}>
          <p className="text-[10px] uppercase tracking-[0.3em] opacity-80" style={{ fontFamily: c.body_font }}>{productName}</p>
          <div>
            <h3 className="break-words leading-tight" data-testid="preview-title"
              style={{ fontFamily: c.title_font, fontSize: Math.min(c.title_size, 56) * 0.75 }}>
              {c.title || "Judul Buku Anda"}
            </h3>
            {c.subtitle && <p className="mt-2 opacity-90" style={{ fontFamily: c.body_font, fontSize: c.body_size + 2 }}>{c.subtitle}</p>}
            <div className="my-4 h-px w-10 bg-current opacity-60" />
            <p className="text-sm tracking-wide" style={{ fontFamily: c.body_font }}>{c.author || "Nama Penulis"}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PagePreview = ({ c }) => (
  <div className="border border-paper-300 bg-white p-6 shadow-sm" data-testid="page-preview">
    <p className="eyebrow mb-3">Contoh halaman isi</p>
    <p className="line-clamp-6 whitespace-pre-line text-ink-800" style={{ fontFamily: c.body_font, fontSize: c.body_size + 3, lineHeight: 1.7 }}>
      {c.manuscript_text || "Tulisan naskah Anda akan tampil di sini dengan huruf dan ukuran yang Anda pilih."}
    </p>
  </div>
);
