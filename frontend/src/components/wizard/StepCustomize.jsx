import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileDrop } from "@/components/FileDrop";
import { FONTS } from "@/lib/api";

const FontSelect = ({ label, value, onChange, testid }) => (
  <div>
    <Label className="mb-2 block">{label}</Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="field h-12 rounded-none" data-testid={testid} style={{ fontFamily: value }}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="bg-white">
        {FONTS.map((f) => (
          <SelectItem key={f} value={f} style={{ fontFamily: f }} data-testid={`${testid}-${f.replace(/\s/g, "-").toLowerCase()}`}>
            {f} — Bismillah, Aa Bb Cc
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

const SizeSlider = ({ label, value, min, max, onChange, testid }) => (
  <div>
    <Label className="mb-3 flex justify-between"><span>{label}</span><span className="font-mono text-terracotta-700">{value}pt</span></Label>
    <Slider value={[value]} min={min} max={max} step={1} onValueChange={([v]) => onChange(v)} data-testid={testid} />
  </div>
);

const Color = ({ label, value, onChange, testid }) => (
  <div>
    <Label className="mb-2 block">{label}</Label>
    <div className="flex items-center gap-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-12 w-14 cursor-pointer border border-paper-300 bg-white" data-testid={testid} />
      <span className="font-mono text-sm">{value}</span>
    </div>
  </div>
);

const Section = ({ title, children }) => (
  <fieldset className="space-y-5 border-t border-paper-300 pt-6">
    <legend className="eyebrow pr-3">{title}</legend>
    {children}
  </fieldset>
);

export const StepCustomize = ({ c, setC }) => (
  <div className="space-y-8">
    <Section title="Teks Cover">
      <div>
        <Label htmlFor="title" className="mb-2 block">Judul buku *</Label>
        <Input id="title" value={c.title} onChange={(e) => setC({ title: e.target.value })} className="field h-12 rounded-none" placeholder="Contoh: Kenangan Keluarga Ahmad" data-testid="custom-title-input" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="subtitle" className="mb-2 block">Subjudul</Label>
          <Input id="subtitle" value={c.subtitle} onChange={(e) => setC({ subtitle: e.target.value })} className="field h-12 rounded-none" data-testid="custom-subtitle-input" />
        </div>
        <div>
          <Label htmlFor="author" className="mb-2 block">Nama penulis / keluarga</Label>
          <Input id="author" value={c.author} onChange={(e) => setC({ author: e.target.value })} className="field h-12 rounded-none" data-testid="custom-author-input" />
        </div>
      </div>
    </Section>
    <Section title="Huruf">
      <div className="grid gap-5 sm:grid-cols-2">
        <FontSelect label="Jenis huruf judul" value={c.title_font} onChange={(v) => setC({ title_font: v })} testid="custom-title-font" />
        <FontSelect label="Jenis huruf isi" value={c.body_font} onChange={(v) => setC({ body_font: v })} testid="custom-body-font" />
        <SizeSlider label="Ukuran huruf judul" value={c.title_size} min={18} max={72} onChange={(v) => setC({ title_size: v })} testid="custom-title-size" />
        <SizeSlider label="Ukuran huruf isi" value={c.body_size} min={8} max={18} onChange={(v) => setC({ body_size: v })} testid="custom-body-size" />
        <Color label="Warna cover" value={c.cover_color} onChange={(v) => setC({ cover_color: v })} testid="custom-cover-color" />
        <Color label="Warna teks cover" value={c.text_color} onChange={(v) => setC({ text_color: v })} testid="custom-text-color" />
      </div>
    </Section>
    <Section title="Foto">
      <FileDrop label="Foto cover" hint="JPG / PNG / WEBP, maks. 20MB" accept="image/*" value={c.cover_photo} onChange={(v) => setC({ cover_photo: v })} testid="upload-cover-photo" />
      <FileDrop label="Foto halaman isi (maks. 30)" hint="Bisa pilih beberapa sekaligus" accept="image/*" multiple value={c.inside_photos} onChange={(v) => setC({ inside_photos: v })} testid="upload-inside-photos" />
    </Section>
    <Section title="Penulisan / Naskah">
      <div>
        <Label htmlFor="manuscript" className="mb-2 block">Ketik naskah langsung</Label>
        <Textarea id="manuscript" rows={8} value={c.manuscript_text} onChange={(e) => setC({ manuscript_text: e.target.value })}
          className="field rounded-none" style={{ fontFamily: c.body_font }} placeholder="Tulis isi buku, doa, biografi, puisi, atau cerita Anda di sini..." data-testid="custom-manuscript-textarea" />
      </div>
      <FileDrop label="Atau unggah file naskah" hint="PDF, DOC, DOCX, TXT" accept=".pdf,.doc,.docx,.txt" value={c.manuscript_file} onChange={(v) => setC({ manuscript_file: v })} testid="upload-manuscript" />
      <div>
        <Label htmlFor="dedication" className="mb-2 block">Kata pengantar / persembahan</Label>
        <Textarea id="dedication" rows={3} value={c.dedication} onChange={(e) => setC({ dedication: e.target.value })} className="field rounded-none" data-testid="custom-dedication-textarea" />
      </div>
      <div>
        <Label htmlFor="notes" className="mb-2 block">Catatan untuk tim desain</Label>
        <Textarea id="notes" rows={3} value={c.notes} onChange={(e) => setC({ notes: e.target.value })} className="field rounded-none" placeholder="Contoh: foto no. 3 di halaman pertama, tambahkan ornamen bunga" data-testid="custom-notes-textarea" />
      </div>
    </Section>
  </div>
);
