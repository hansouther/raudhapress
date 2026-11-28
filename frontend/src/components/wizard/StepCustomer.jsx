import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

const Field = ({ id, label, value, onChange, ...rest }) => (
  <div>
    <Label htmlFor={id} className="mb-2 block">{label}</Label>
    <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field h-12 rounded-none" data-testid={`customer-${id}-input`} {...rest} />
  </div>
);

export const StepCustomer = ({ cust, setCust, acc, setAcc, me }) => (
  <div className="space-y-8">
    <div className="grid gap-5 sm:grid-cols-2">
      <Field id="name" label="Nama lengkap *" value={cust.name} onChange={(v) => setCust({ name: v })} />
      <Field id="phone" label="No. WhatsApp *" value={cust.phone} onChange={(v) => setCust({ phone: v })} placeholder="08xxxxxxxxxx" inputMode="tel" />
      <Field id="email" label="Email (opsional)" value={cust.email} onChange={(v) => setCust({ email: v })} type="email" />
    </div>
    <div>
      <Label htmlFor="address" className="mb-2 block">Alamat pengiriman *</Label>
      <Textarea id="address" rows={3} value={cust.address} onChange={(e) => setCust({ address: e.target.value })} className="field rounded-none" data-testid="customer-address-input" />
    </div>
    {me ? (
      <div className="border border-sage-300 bg-sage-50 p-5 text-sm text-sage-800" data-testid="wizard-logged-in-note">
        Anda sedang masuk sebagai <b>{me.username}</b>. Pesanan ini akan otomatis ditambahkan ke akun tersebut.
      </div>
    ) : (
      <div className="border border-paper-300 bg-paper-100 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-semibold">Sudah pernah pesan sebelumnya?</p>
            <p className="mt-1 text-sm text-ink-600">Gunakan akun lama agar semua pesanan terkumpul di satu portal. Jika lupa, biarkan nonaktif dan kami buatkan akun baru.</p>
          </div>
          <Switch checked={acc.use} onCheckedChange={(v) => setAcc({ use: v })} data-testid="use-existing-account-switch" />
        </div>
        {acc.use && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ex-user" className="mb-2 block">Username akun lama</Label>
              <Input id="ex-user" value={acc.username} onChange={(e) => setAcc({ username: e.target.value })} className="h-11 rounded-none bg-white" data-testid="existing-username-input" />
            </div>
            <div>
              <Label htmlFor="ex-num" className="mb-2 block">Nomor pesanan lama</Label>
              <Input id="ex-num" value={acc.order_number} onChange={(e) => setAcc({ order_number: e.target.value.toUpperCase() })} className="h-11 rounded-none bg-white font-mono" placeholder="RP..." data-testid="existing-order-number-input" />
            </div>
          </div>
        )}
      </div>
    )}
  </div>
);
