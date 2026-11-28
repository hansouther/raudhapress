import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useSettings } from "@/lib/api";

const LINKS = [
  { href: "/#layanan", label: "Layanan" },
  { href: "/#produk", label: "Produk" },
  { href: "/#cara-pesan", label: "Cara Pesan" },
  { href: "/#faq", label: "FAQ" },
];

export const Brand = ({ dark = false }) => {
  const s = useSettings();
  return (
    <Link to="/" data-testid="brand-home-link" className="flex items-center gap-2">
      <span className={`grid h-9 w-9 place-items-center ${dark ? "bg-paper-50 text-terracotta-800" : "bg-terracotta-800 text-paper-50"}`}>
        <BookOpen className="h-4 w-4" />
      </span>
      <span className={`font-display text-xl font-bold tracking-tight ${dark ? "text-paper-50" : "text-ink-900"}`}>
        {s?.store_name || "RaudhaPress"}
      </span>
    </Link>
  );
};

const NavLinks = ({ onClick }) =>
  LINKS.map((l) => (
    <a key={l.href} href={l.href} onClick={onClick} data-testid={`nav-${l.label.toLowerCase().replace(/\s/g, "-")}`}
      className="text-sm font-medium text-ink-700 transition-colors duration-200 hover:text-terracotta-700">
      {l.label}
    </a>
  ));

export const SiteHeader = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-paper-300 bg-paper-50/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-10">
        <Brand />
        <nav className="hidden items-center gap-8 md:flex"><NavLinks /></nav>
        <div className="hidden items-center gap-3 md:flex">
          <Button asChild variant="outline" className="rounded-none border-ink-900" data-testid="header-track-order-btn">
            <Link to="/pembeli/masuk">Cek Pesanan</Link>
          </Button>
          <Button asChild className="rounded-none bg-terracotta-600 hover:bg-terracotta-700" data-testid="header-order-btn">
            <Link to="/pesan">Pesan Sekarang</Link>
          </Button>
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" data-testid="mobile-menu-btn"><Menu /></Button>
          </SheetTrigger>
          <SheetContent className="flex flex-col gap-6 bg-paper-50 pt-14">
            <NavLinks onClick={() => setOpen(false)} />
            <Button asChild variant="outline" className="rounded-none" data-testid="mobile-track-order-btn">
              <Link to="/pembeli/masuk">Cek Pesanan</Link>
            </Button>
            <Button asChild className="rounded-none bg-terracotta-600 hover:bg-terracotta-700" data-testid="mobile-order-btn">
              <Link to="/pesan">Pesan Sekarang</Link>
            </Button>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
};
