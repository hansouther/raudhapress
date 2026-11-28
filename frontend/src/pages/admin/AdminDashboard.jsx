import { useQuery } from "@tanstack/react-query";
import { PageTitle, Panel } from "@/components/PortalShell";
import { AdminShell } from "@/pages/admin/AdminShell";
import { OrdersTable } from "@/pages/admin/OrdersTable";
import { api, rupiah } from "@/lib/api";

const Stat = ({ label, value, testid, accent }) => (
  <div className={`border p-6 ${accent ? "border-terracotta-700 bg-terracotta-800 text-paper-50" : "border-paper-300 bg-white"}`} data-testid={testid}>
    <p className={`text-xs uppercase tracking-wider ${accent ? "text-terracotta-200" : "text-ink-500"}`}>{label}</p>
    <p className="mt-3 font-mono text-2xl font-semibold">{value}</p>
  </div>
);

export default function AdminDashboard() {
  const { data } = useQuery({ queryKey: ["admin-stats"], queryFn: () => api.get("/admin/stats").then((r) => r.data) });
  const max = Math.max(1, ...(data?.by_stage || []).map((s) => s.count));
  return (
    <AdminShell>
      <PageTitle eyebrow="Ringkasan" title="Dashboard" />
      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label="Pendapatan diterima" value={rupiah(data.revenue)} testid="stat-revenue" accent />
            <Stat label="Belum dibayar" value={rupiah(data.outstanding)} testid="stat-outstanding" />
            <Stat label="Total pesanan" value={data.total_orders} testid="stat-total-orders" />
            <Stat label="Menunggu DP" value={data.waiting_dp} testid="stat-waiting-dp" />
            <Stat label="Bukti bayar perlu dicek" value={data.pending_proofs} testid="stat-pending-proofs" />
          </div>
          <div className="mt-6 grid gap-6 xl:grid-cols-12">
            <Panel title="Pesanan per tahap" className="xl:col-span-4" testid="stage-breakdown">
              <div className="space-y-3">
                {data.by_stage.map((s) => (
                  <div key={s.key}>
                    <div className="flex justify-between text-sm"><span>{s.label}</span><span className="font-mono">{s.count}</span></div>
                    <div className="mt-1 h-1.5 bg-paper-200"><div className="h-full bg-terracotta-600" style={{ width: `${(s.count / max) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </Panel>
            <div className="xl:col-span-8">
              <h2 className="mb-4 text-base font-semibold md:text-lg">Pesanan terbaru</h2>
              <OrdersTable orders={data.recent} testid="recent-orders-table" />
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
