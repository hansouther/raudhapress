import { LayoutDashboard, Package, BookCopy, Users, Settings } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { useSettings } from "@/lib/api";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/pesanan", label: "Pesanan", icon: Package },
  { to: "/admin/produk", label: "Produk", icon: BookCopy },
  { to: "/admin/pembeli", label: "Akun Pembeli", icon: Users },
  { to: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
];

export const AdminShell = ({ children }) => {
  const s = useSettings();
  return (
    <PortalShell role="admin" title="Portal Admin" nav={NAV} user="Administrator">
      {s?.whatsapp_number === "6280000000000" && (
        <div className="mb-6 border border-terracotta-300 bg-terracotta-50 px-4 py-3 text-sm text-terracotta-800" data-testid="admin-placeholder-warning">
          Nomor WhatsApp admin masih placeholder. Ubah di menu Pengaturan agar tombol WhatsApp berfungsi.
        </div>
      )}
      {children}
    </PortalShell>
  );
};
