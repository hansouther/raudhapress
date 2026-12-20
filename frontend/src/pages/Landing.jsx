import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Type, ImagePlus, PenLine, Wallet, MessageCircle, LineChart, ArrowRight, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WhatsAppFloat } from "@/components/WhatsApp";
import { api, rupiah, useSettings, fileUrl } from "@/lib/api";

const fade = (d = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.6, delay: d } });

const SERVICES = [
  { icon: Type, title: "Custom Huruf", text: "Pilih jenis & ukuran huruf untuk judul dan isi buku, termasuk huruf bernuansa Arab.", span: "md:col-span-2" },
  { icon: ImagePlus, title: "Foto di Buku", text: "Unggah foto untuk cover dan halaman isi, kami tata dengan rapi." },
  { icon: PenLine, title: "Tulisan Anda Sendiri", text: "Ketik langsung naskah atau unggah file Word/PDF, plus kata pengantar & persembahan." },
  { icon: Wallet, title: "Bayar DP Dulu", text: "Cukup bayar uang muka untuk memulai produksi, pelunasan menyusul.", span: "md:col-span-2" },
];

const STEPS = [
  ["Pilih produk & jumlah", "Tentukan jenis buku, ukuran, cover, kertas, dan jumlah eksemplar."],
  ["Kustomisasi buku", "Atur huruf, warna, unggah foto, dan tulis naskah Anda dengan pratinjau langsung."],
  ["Bayar DP", "Bayar DP secara online. Akun portal pembeli langsung dibuat otomatis."],
  ["Pantau & lunasi", "Lihat progres desain hingga pengiriman, lunasi kapan saja, tanya admin via WhatsApp."],
];

const FAQ = [
  ["Bagaimana saya mendapatkan akun portal pembeli?", "Akun dibuat otomatis saat Anda menyelesaikan pemesanan. Anda akan menerima username, dan password-nya adalah nomor pesanan Anda."],
  ["Saya sudah pernah pesan, apakah harus membuat akun baru?", "Tidak perlu. Saat memesan lagi, masukkan username dan nomor pesanan lama Anda di langkah Data Pemesan agar pesanan baru masuk ke akun yang sama. Jika lupa, sistem akan membuatkan akun baru."],
  ["Berapa besar DP yang harus dibayar?", "Besaran DP tertera di setiap produk (umumnya 50% dari total). Anda juga bisa langsung membayar lunas."],
  ["Bagaimana cara mengetahui progres cetak?", "Masuk ke Portal Pembeli untuk melihat timeline: Desain, Cetak, Finishing, hingga Pengiriman. Admin juga akan menghubungi via WhatsApp."],
  ["File apa saja yang bisa diunggah?", "Foto JPG/PNG/WEBP dan naskah PDF, DOC, DOCX, atau TXT dengan ukuran maksimal 20MB per file."],
];

const Hero = ({ s }) => (
  <section className="grain relative overflow-hidden bg-paper-100">
    <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 py-16 lg:grid-cols-12 lg:gap-16 lg:px-10 lg:py-24">
      <motion.div {...fade()} className="lg:col-span-5">
        <p className="eyebrow mb-6">{s?.tagline}</p>
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink-900 sm:text-5xl lg:text-6xl" data-testid="hero-title">
          {s?.hero_title}
        </h1>
        <p className="mt-6 max-w-md text-base leading-relaxed text-ink-600">{s?.hero_subtitle}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-12 rounded-none bg-terracotta-600 px-7 hover:bg-terracotta-700" data-testid="hero-order-btn">
            <Link to="/pesan">Mulai Pesan Buku <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 rounded-none border-ink-900 px-7" data-testid="hero-track-btn">
            <Link to="/pembeli/masuk">Lacak Pesanan</Link>
          </Button>
        </div>
      </motion.div>
      <motion.div {...fade(0.15)} className="relative lg:col-span-7">
        <img src="/images/buku.jpeg" alt="Mesin cetak" className="aspect-[4/3] w-full object-cover" />
        <div className="absolute -bottom-6 left-6 max-w-xs border border-paper-300 bg-white p-5 shadow-xl md:-left-10">
          <p className="eyebrow mb-1">Pantau Real-time</p>
          <p className="text-sm text-ink-700">Desain → Cetak → Finishing → Pengiriman. Semua terlihat di portal pembeli.</p>
        </div>
      </motion.div>
    </div>
  </section>
);

const Services = () => (
  <section id="layanan" className="mx-auto max-w-7xl px-5 py-20 lg:px-10 lg:py-32">
    <motion.div {...fade()} className="mb-14 max-w-2xl">
      <p className="eyebrow mb-3">Layanan</p>
      <h2 className="font-display text-3xl tracking-tight text-ink-900 md:text-4xl">Buku yang benar-benar milik Anda</h2>
    </motion.div>
    <div className="grid grid-cols-1 gap-px border border-paper-300 bg-paper-300 md:grid-cols-3">
      {SERVICES.map(({ icon: Icon, title, text, span = "" }, i) => (
        <motion.div key={title} {...fade(i * 0.08)} className={`group bg-white p-8 transition-colors duration-300 hover:bg-paper-50 lg:p-12 ${span}`}>
          <Icon className="h-7 w-7 text-terracotta-600 transition-transform duration-300 group-hover:-translate-y-1" />
          <h3 className="mt-6 text-xl font-semibold text-ink-900">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">{text}</p>
        </motion.div>
      ))}
    </div>
  </section>
);

const HowTo = () => (
  <section id="cara-pesan" className="bg-ink-900 text-paper-100">
    <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:grid-cols-12 lg:px-10 lg:py-32">
      <div className="lg:col-span-4">
        <p className="eyebrow mb-3 !text-terracotta-400">Cara Pesan</p>
        <h2 className="font-display text-3xl tracking-tight md:text-4xl">Empat langkah menuju buku cetak Anda</h2>
        <img src="/images/manuscript.jpg" alt="Naskah" className="mt-10 hidden aspect-[4/3] w-full object-cover opacity-80 lg:block" />
      </div>
      <ol className="space-y-10 lg:col-span-7 lg:col-start-6">
        {STEPS.map(([t, d], i) => (
          <motion.li key={t} {...fade(i * 0.1)} className="flex gap-6 border-b border-ink-700 pb-10 last:border-0">
            <span className="font-display text-5xl text-terracotta-400">0{i + 1}</span>
            <div>
              <h3 className="text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-paper-400">{d}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  </section>
);

const Catalog = () => {
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: () => api.get("/products").then((r) => r.data) });
  return (
    <section id="produk" className="mx-auto max-w-7xl px-5 py-20 lg:px-10 lg:py-32">
      <div className="mb-14 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">Produk</p>
          <h2 className="font-display text-3xl tracking-tight text-ink-900 md:text-4xl">Pilih buku yang ingin dicetak</h2>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p, i) => (
          <motion.article key={p.id} {...fade(i * 0.08)} data-testid={`product-card-${i}`}
            className="group flex flex-col border border-paper-300 bg-white transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md">
            <div className="aspect-[4/3] overflow-hidden bg-paper-200">
              {p.image_url && <img src={fileUrl(p.image_url)} alt={p.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs uppercase tracking-wider text-ink-500">{p.category}</p>
              <h3 className="mt-2 text-xl font-semibold text-ink-900">{p.name}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-ink-600">{p.description}</p>
              <div className="mt-6 flex items-end justify-between border-t border-paper-200 pt-4">
                <div>
                  <p className="text-xs text-ink-500">Mulai dari / eks.</p>
                  <p className="font-mono text-lg font-semibold">{rupiah(p.base_price)}</p>
                  <p className="text-xs text-sage-700">DP {p.dp_percent}% · min. {p.min_qty} eks.</p>
                </div>
                <Button asChild className="rounded-none bg-ink-900 hover:bg-terracotta-700" data-testid={`product-order-btn-${i}`}>
                  <Link to={`/pesan/${p.id}`}>Pesan</Link>
                </Button>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
};

const PortalInfo = ({ s }) => (
  <section className="border-y border-paper-300 bg-paper-100">
    <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-2 lg:px-10">
      <motion.div {...fade()}>
        <p className="eyebrow mb-3">Tentang Kami</p>
        <h2 className="font-display text-3xl tracking-tight text-ink-900 md:text-4xl">{s?.store_name}</h2>
        <p className="mt-6 whitespace-pre-line leading-relaxed text-ink-600" data-testid="about-text">{s?.about}</p>
      </motion.div>
      <motion.div {...fade(0.1)} className="grid gap-4">
        {[[KeyRound, "Akun otomatis", "Login cukup dengan username & nomor pesanan, tanpa daftar manual."],
          [LineChart, "Progres transparan", "Setiap tahap produksi tercatat lengkap dengan tanggal."],
          [MessageCircle, "Tindak lanjut via WhatsApp", "Konfirmasi pelunasan & progres langsung dengan admin."]].map(([Icon, t, d]) => (
          <div key={t} className="flex gap-4 border border-paper-300 bg-white p-6">
            <Icon className="h-6 w-6 shrink-0 text-terracotta-600" />
            <div><p className="font-semibold">{t}</p><p className="mt-1 text-sm text-ink-600">{d}</p></div>
          </div>
        ))}
      </motion.div>
    </div>
  </section>
);

const Faq = () => (
  <section id="faq" className="mx-auto max-w-3xl px-5 py-20 lg:py-32">
    <p className="eyebrow mb-3">FAQ</p>
    <h2 className="mb-10 font-display text-3xl tracking-tight text-ink-900 md:text-4xl">Pertanyaan yang sering diajukan</h2>
    <Accordion type="single" collapsible>
      {FAQ.map(([q, a], i) => (
        <AccordionItem key={q} value={`f${i}`} className="border-paper-300">
          <AccordionTrigger className="text-left text-base" data-testid={`faq-item-${i}`}>{q}</AccordionTrigger>
          <AccordionContent className="leading-relaxed text-ink-600">{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);

const Cta = () => (
  <section className="relative overflow-hidden bg-terracotta-800">
    <img src="/images/paper.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
    <div className="relative mx-auto max-w-7xl px-5 py-20 text-paper-50 lg:px-10">
      <h2 className="max-w-2xl font-display text-3xl tracking-tight md:text-5xl">Siap mencetak cerita Anda?</h2>
      <Button asChild size="lg" className="mt-8 h-12 rounded-none bg-paper-50 px-8 text-terracotta-800 hover:bg-white" data-testid="cta-order-btn">
        <Link to="/pesan">Pesan Sekarang</Link>
      </Button>
    </div>
  </section>
);

export default function Landing() {
  const s = useSettings();
  return (
    <div data-testid="landing-page">
      <SiteHeader />
      <Hero s={s} />
      <Services />
      <HowTo />
      <Catalog />
      <PortalInfo s={s} />
      <Faq />
      <Cta />
      <SiteFooter />
      {s && <WhatsAppFloat phone={s.whatsapp_number} text={`Assalamu'alaikum ${s.store_name}, saya ingin bertanya tentang pemesanan buku.`} />}
    </div>
  );
}
