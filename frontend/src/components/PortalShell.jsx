import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { Brand } from "@/components/site/SiteHeader";
import { TOKENS } from "@/lib/api";

export const PortalShell = ({ role, title, nav, user, children }) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const logout = () => {
    localStorage.removeItem(TOKENS[role]);
    navigate(role === "admin" ? "/admin/masuk" : "/pembeli/masuk");
  };
  const side = (
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-paper-300 bg-paper-100 transition-transform duration-300 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-16 items-center justify-between border-b border-paper-300 px-5">
        <Brand />
        <button className="lg:hidden" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button>
      </div>
      <p className="eyebrow px-5 pb-2 pt-6">{title}</p>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} data-testid={`portal-nav-${label.toLowerCase().replace(/\s/g, "-")}`}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${isActive ? "bg-ink-900 text-paper-50" : "text-ink-700 hover:bg-paper-200"}`}>
            <Icon className="h-4 w-4" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-paper-300 p-4">
        <p className="truncate text-xs text-ink-500">Masuk sebagai</p>
        <p className="truncate text-sm font-semibold" data-testid="portal-user">{user}</p>
        <button onClick={logout} data-testid="portal-logout-btn"
          className="mt-3 flex items-center gap-2 text-sm text-terracotta-700 hover:text-terracotta-900">
          <LogOut className="h-4 w-4" /> Keluar
        </button>
      </div>
    </aside>
  );
  return (
    <div className="flex min-h-screen bg-paper-50">
      {side}
      {open && <div className="fixed inset-0 z-40 bg-ink-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-paper-300 bg-white px-5 lg:hidden">
          <button onClick={() => setOpen(true)} data-testid="portal-menu-btn"><Menu className="h-5 w-5" /></button>
          <span className="font-semibold">{title}</span>
        </div>
        <main className="flex-1 p-5 md:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
};

export const PageTitle = ({ eyebrow, title, action }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900 md:text-4xl">{title}</h1>
    </div>
    {action}
  </div>
);

export const Panel = ({ title, children, className = "", testid }) => (
  <section className={`border border-paper-300 bg-white p-6 ${className}`} data-testid={testid}>
    {title && <h2 className="mb-5 text-base font-semibold text-ink-900 md:text-lg">{title}</h2>}
    {children}
  </section>
);
