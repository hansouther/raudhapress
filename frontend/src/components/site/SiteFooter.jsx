import { Link } from "react-router-dom";
import { MapPin, Mail, Clock, Phone } from "lucide-react";
import { Brand } from "@/components/site/SiteHeader";
import { useSettings, waLink } from "@/lib/api";

export const SiteFooter = () => {
  const s = useSettings();
  if (!s) return null;
  const rows = [
    { icon: Phone, text: `+${s.whatsapp_number}`, href: waLink(s.whatsapp_number, `Halo ${s.store_name}, saya ingin bertanya.`) },
    { icon: Mail, text: s.email },
    { icon: MapPin, text: s.address },
    { icon: Clock, text: s.operating_hours },
  ];
  return (
    <footer className="bg-ink-900 text-paper-200" data-testid="site-footer">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-5">
          <Brand dark />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-paper-400">{s.tagline}</p>
        </div>
        <div className="space-y-3 lg:col-span-4">
          <p className="eyebrow !text-terracotta-400">Kontak</p>
          {rows.map(({ icon: Icon, text, href }) => (
            <p key={text} className="flex items-start gap-3 text-sm">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-400" />
              {href ? <a href={href} target="_blank" rel="noreferrer" className="hover:text-white">{text}</a> : text}
            </p>
          ))}
        </div>
        <div className="space-y-3 text-sm lg:col-span-3">
          <p className="eyebrow !text-terracotta-400">Portal</p>
          <Link to="/pesan" className="block hover:text-white" data-testid="footer-order-link">Pesan Buku</Link>
          <Link to="/pembeli/masuk" className="block hover:text-white" data-testid="footer-buyer-link">Portal Pembeli</Link>
          <Link to="/admin/masuk" className="block hover:text-white" data-testid="footer-admin-link">Portal Admin</Link>
        </div>
      </div>
      <div className="border-t border-ink-700 py-6 text-center text-xs text-paper-500">
        © {new Date().getFullYear()} {s.store_name}. Semua hak dilindungi.
      </div>
    </footer>
  );
};
