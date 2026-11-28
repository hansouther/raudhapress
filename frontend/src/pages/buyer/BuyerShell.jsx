import { Package, PlusCircle, MessageCircle } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { useSettings, waLink } from "@/lib/api";

export const BuyerShell = ({ me, children }) => {
  const s = useSettings();
  const nav = [
    { to: "/pembeli", label: "Pesanan Saya", icon: Package, end: true },
    { to: "/pesan", label: "Pesan Lagi", icon: PlusCircle },
  ];
  return (
    <PortalShell role="buyer" title="Portal Pembeli" nav={nav} user={me ? `${me.name} (${me.username})` : "..."}>
      <div className="pb-20">{children}</div>
      {s && (
        <a href={waLink(s.whatsapp_number, `Assalamu'alaikum Admin ${s.store_name}, saya ${me?.name || ""} (username ${me?.username || ""}) ingin bertanya.`)}
          target="_blank" rel="noreferrer" data-testid="buyer-wa-float"
          className="fixed bottom-6 right-6 z-30 flex items-center gap-2 bg-[#1F7A4D] px-4 py-3 text-sm font-semibold text-white shadow-xl transition-transform duration-300 hover:-translate-y-1">
          <MessageCircle className="h-4 w-4" /> Chat Admin
        </a>
      )}
    </PortalShell>
  );
};
