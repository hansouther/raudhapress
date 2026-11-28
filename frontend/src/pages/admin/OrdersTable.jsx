import { useNavigate } from "react-router-dom";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PayBadge } from "@/pages/buyer/BuyerHome";
import { rupiah, fmtDate } from "@/lib/api";

export const OrdersTable = ({ orders, testid = "orders-table" }) => {
  const navigate = useNavigate();
  return (
    <div className="overflow-x-auto border border-paper-300 bg-white">
      <Table data-testid={testid}>
        <TableHeader>
          <TableRow className="bg-paper-100 hover:bg-paper-100">
            <TableHead>No. Pesanan</TableHead><TableHead>Pembeli</TableHead><TableHead>Produk</TableHead>
            <TableHead>Total</TableHead><TableHead>Bayar</TableHead><TableHead>Progres</TableHead><TableHead>Tanggal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => (
            <TableRow key={o.id} className="cursor-pointer" onClick={() => navigate(`/admin/pesanan/${o.id}`)} data-testid={`order-row-${o.order_number}`}>
              <TableCell className="font-mono text-terracotta-700">{o.order_number}</TableCell>
              <TableCell><p className="font-medium">{o.customer.name}</p><p className="text-xs text-ink-500">{o.customer.phone}</p></TableCell>
              <TableCell><p>{o.product.name}</p><p className="text-xs text-ink-500">{o.quantity} eks</p></TableCell>
              <TableCell className="font-mono">{rupiah(o.pricing.total)}</TableCell>
              <TableCell><PayBadge status={o.payment_status} />{o.pending_proofs > 0 && <span className="mt-1 block text-xs font-semibold text-terracotta-700" data-testid={`order-pending-proof-${o.order_number}`}>Bukti perlu dicek</span>}</TableCell>
              <TableCell className="text-sm font-medium">{o.stage_label}</TableCell>
              <TableCell className="whitespace-nowrap text-xs text-ink-500">{fmtDate(o.created_at)}</TableCell>
            </TableRow>
          ))}
          {!orders.length && (
            <TableRow><TableCell colSpan={7} className="py-10 text-center text-ink-500">Belum ada pesanan</TableCell></TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};
