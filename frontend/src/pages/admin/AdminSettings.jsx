import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageTitle, Panel } from "@/components/PortalShell";
import { AdminShell } from "@/pages/admin/AdminShell";
import { BankAccountsEditor } from "@/pages/admin/BankAccountsEditor";
import { api, errMsg, useSettings, BACKEND_URL } from "@/lib/api";

const FIELDS = [
  ["store_name", "Nama toko"], ["tagline", "Tagline"], ["whatsapp_number", "Nomor WhatsApp admin (format 628xxx)"],
  ["email", "Email"], ["instagram", "Instagram"], ["operating_hours", "Jam operasional"],
];
const AREAS = [["hero_title", "Judul hero halaman utama"], ["hero_subtitle", "Subjudul hero"], ["about", "Tentang RaudhaPress"], ["address", "Alamat"]];

const PasswordForm = () => {
  const [cur, setCur] = useState("");
  const [nw, setNw] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try { await api.put("/admin/password", { current_password: cur, new_password: nw }); toast.success("Password diubah"); setCur(""); setNw(""); }
    catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <Input type="password" placeholder="Password lama" value={cur} onChange={(e) => setCur(e.target.value)} className="rounded-none" data-testid="admin-current-password" required />
      <Input type="password" placeholder="Password baru (min. 6 karakter)" value={nw} onChange={(e) => setNw(e.target.value)} className="rounded-none" data-testid="admin-new-password" required />
      <Button type="submit" variant="outline" className="w-full rounded-none" data-testid="admin-change-password-btn">Ubah Password</Button>
    </form>
  );
};

export default function AdminSettings() {
  const s = useSettings();
  const qc = useQueryClient();
  const [f, setF] = useState(null);
  useEffect(() => { if (s && !f) setF(s); }, [s, f]);
  const save = async (e) => {
    e.preventDefault();
    if (!/^[0-9]{8,16}$/.test(f.whatsapp_number || "")) return toast.error("Nomor WhatsApp harus angka saja dengan format 628xxxxxxxxxx");
    if (!(Number(f.default_dp_percent) >= 1 && Number(f.default_dp_percent) <= 100)) return toast.error("DP default harus 1 - 100%");
    if ((f.bank_accounts || []).some((a) => !a.bank.trim() || !a.account_number.trim())) return toast.error("Lengkapi nama bank dan nomor rekening");
    try {
      const { data } = await api.put("/admin/settings", { ...f, default_dp_percent: Number(f.default_dp_percent) });
      qc.setQueryData(["settings"], { ...s, ...data });
      toast.success("Pengaturan disimpan");
    } catch (err) { toast.error(errMsg(err)); }
  };
  if (!f) return <AdminShell />;
  return (
    <AdminShell>
      <PageTitle eyebrow="Toko" title="Pengaturan" />
      <div className="grid gap-6 xl:grid-cols-12">
        <form onSubmit={save} className="xl:col-span-8" data-testid="settings-form">
          <Panel title="Informasi toko & teks website">
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map(([k, label]) => (
                <div key={k}><Label className="mb-2 block">{label}</Label>
                  <Input value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="rounded-none" data-testid={`settings-${k}-input`} /></div>
              ))}
              <div><Label className="mb-2 block">DP default produk baru (%)</Label>
                <Input type="number" value={f.default_dp_percent} onChange={(e) => setF({ ...f, default_dp_percent: e.target.value })} className="rounded-none font-mono" data-testid="settings-default_dp_percent-input" /></div>
            </div>
            <div className="mt-4 space-y-4">
              {AREAS.map(([k, label]) => (
                <div key={k}><Label className="mb-2 block">{label}</Label>
                  <Textarea value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="rounded-none" data-testid={`settings-${k}-input`} /></div>
              ))}
            </div>
            <div className="mt-6">
              <p className="mb-1 text-base font-semibold">Rekening transfer manual</p>
              <p className="mb-4 text-sm text-ink-600">Logo, nomor rekening dan nama ini tampil di halaman pembayaran pembeli.</p>
              <BankAccountsEditor value={f.bank_accounts || []} onChange={(v) => setF({ ...f, bank_accounts: v })} />
            </div>
            <Button type="submit" className="mt-6 rounded-none bg-terracotta-600 px-8 hover:bg-terracotta-700" data-testid="settings-save-btn">Simpan Pengaturan</Button>
          </Panel>
        </form>
        <div className="space-y-6 xl:col-span-4">
          <Panel title="Pembayaran Midtrans" testid="midtrans-status-panel">
            <p className={`text-sm font-semibold ${s.payment_demo ? "text-terracotta-700" : "text-sage-700"}`} data-testid="midtrans-mode">
              {s.payment_demo ? "Mode DEMO (kunci Midtrans belum diisi)" : "Midtrans aktif"}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-ink-600">
              Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di file backend/.env server Anda, lalu restart backend.
              Atur Payment Notification URL di dashboard Midtrans ke:
            </p>
            <code className="mt-2 block break-all bg-paper-100 p-2 text-xs">{BACKEND_URL}/api/payments/midtrans/notification</code>
          </Panel>
          <Panel title="Keamanan"><PasswordForm /></Panel>
        </div>
      </div>
    </AdminShell>
  );
}
