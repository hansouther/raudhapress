import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageTitle } from "@/components/PortalShell";
import { AdminShell } from "@/pages/admin/AdminShell";
import { OrdersTable } from "@/pages/admin/OrdersTable";
import { api, STAGES } from "@/lib/api";

export default function AdminOrders() {
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("all");
  const { data = [] } = useQuery({
    queryKey: ["admin-orders", q, stage],
    queryFn: () => api.get("/admin/orders", { params: { q, stage: stage === "all" ? "" : stage } }).then((r) => r.data),
  });
  return (
    <AdminShell>
      <PageTitle eyebrow="Manajemen" title="Pesanan" />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nomor pesanan, nama, no. HP, username..."
            className="h-11 rounded-none bg-white pl-9" data-testid="admin-orders-search" />
        </div>
        <Select value={stage} onValueChange={setStage}>
          <SelectTrigger className="h-11 w-56 rounded-none bg-white" data-testid="admin-orders-stage-filter"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value="all" data-testid="stage-filter-all">Semua tahap</SelectItem>
            {STAGES.map((s) => <SelectItem key={s.key} value={s.key} data-testid={`stage-filter-${s.key}`}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <OrdersTable orders={data} />
    </AdminShell>
  );
}
