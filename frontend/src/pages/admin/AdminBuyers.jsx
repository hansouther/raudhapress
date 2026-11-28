import { useQuery } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle } from "@/components/PortalShell";
import { WhatsAppButton } from "@/components/WhatsApp";
import { AdminShell } from "@/pages/admin/AdminShell";
import { api, fmtDate, portalUrl, useSettings } from "@/lib/api";

export default function AdminBuyers() {
  const s = useSettings();
  const { data = [] } = useQuery({ queryKey: ["admin-buyers"], queryFn: () => api.get("/admin/buyers").then((r) => r.data) });
  return (
    <AdminShell>
      <PageTitle eyebrow="Otomatis dibuat saat pemesanan" title="Akun Pembeli" />
      <div className="overflow-x-auto border border-paper-300 bg-white">
        <Table data-testid="admin-buyers-table">
          <TableHeader>
            <TableRow className="bg-paper-100 hover:bg-paper-100">
              <TableHead>Username</TableHead><TableHead>Nama</TableHead><TableHead>WhatsApp</TableHead>
              <TableHead>Pesanan pertama</TableHead><TableHead>Jml pesanan</TableHead><TableHead>Dibuat</TableHead><TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((b) => (
              <TableRow key={b.id} data-testid={`buyer-row-${b.username}`}>
                <TableCell className="font-mono font-semibold">{b.username}</TableCell>
                <TableCell>{b.name}</TableCell>
                <TableCell>+{b.phone}</TableCell>
                <TableCell className="font-mono">{b.first_order_number}</TableCell>
                <TableCell>{b.order_count}</TableCell>
                <TableCell className="text-xs text-ink-500">{fmtDate(b.created_at)}</TableCell>
                <TableCell>
                  <WhatsAppButton phone={b.phone} variant="outline" label="Kirim akun" testid={`buyer-wa-${b.username}`}
                    text={`Assalamu'alaikum ${b.name}, akun portal pembeli ${s?.store_name} Anda: username *${b.username}*, password *${b.first_order_number}* (atau nomor pesanan Anda lainnya). Login di ${portalUrl()}`} />
                </TableCell>
              </TableRow>
            ))}
            {!data.length && <TableRow><TableCell colSpan={7} className="py-10 text-center text-ink-500">Belum ada akun pembeli</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  );
}
