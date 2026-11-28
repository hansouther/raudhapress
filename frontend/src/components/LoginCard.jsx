import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brand } from "@/components/site/SiteHeader";

export const LoginCard = ({ eyebrow, title, desc, userLabel, passLabel, passType = "text", onSubmit, footer, testid, image }) => {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await onSubmit(u, p);
    setBusy(false);
  };
  return (
    <div className="grid min-h-screen bg-paper-50 lg:grid-cols-2" data-testid={testid}>
      <div className="relative hidden lg:block">
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 to-transparent" />
      </div>
      <div className="flex flex-col justify-center px-6 py-12 sm:px-16">
        <Brand />
        <form onSubmit={submit} className="mt-14 w-full max-w-md space-y-5">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm leading-relaxed text-ink-600">{desc}</p>
          <div>
            <Label htmlFor="login-user" className="mb-2 block">{userLabel}</Label>
            <Input id="login-user" value={u} onChange={(e) => setU(e.target.value)} required autoComplete="username"
              className="field h-12 rounded-none" data-testid="login-username-input" />
          </div>
          <div>
            <Label htmlFor="login-pass" className="mb-2 block">{passLabel}</Label>
            <Input id="login-pass" type={passType} value={p} onChange={(e) => setP(passType === "text" ? e.target.value.toUpperCase() : e.target.value)} required
              autoComplete="current-password" className="field h-12 rounded-none font-mono" data-testid="login-password-input" />
          </div>
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-none bg-terracotta-600 hover:bg-terracotta-700" data-testid="login-submit-btn">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Masuk
          </Button>
          {footer}
        </form>
      </div>
    </div>
  );
};
