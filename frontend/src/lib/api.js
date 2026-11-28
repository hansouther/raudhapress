import axios from "axios";
import { useQuery } from "@tanstack/react-query";

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const TOKENS = { buyer: "rp_buyer_token", admin: "rp_admin_token" };
export const api = axios.create({ baseURL: `${BACKEND_URL}/api` });

const roleOf = (url = "") => (url.startsWith("/admin") ? "admin" : "buyer");

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem(TOKENS[roleOf(cfg.url)]);
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const url = err.config?.url || "";
    const guarded = url.startsWith("/admin/") || url.startsWith("/buyer/");
    if (err.response?.status === 401 && guarded && !url.endsWith("/login") && !err.config?.quiet) {
      const role = roleOf(url);
      localStorage.removeItem(TOKENS[role]);
      window.location.href = role === "admin" ? "/admin/masuk" : "/pembeli/masuk";
    }
    return Promise.reject(err);
  },
);

export const errMsg = (e) => {
  const d = e?.response?.data?.detail;
  if (Array.isArray(d)) return d.map((x) => `${x.loc?.slice(-1)[0]}: ${x.msg}`).join(", ");
  return d || "Terjadi kesalahan, silakan coba lagi";
};

export const useSettings = () =>
  useQuery({ queryKey: ["settings"], queryFn: () => api.get("/settings").then((r) => r.data) }).data;

export const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
export const fileUrl = (u) => (!u ? "" : u.startsWith("/api") ? BACKEND_URL + u : u);
export const waLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
export const fmtDate = (iso) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const STAGES = [
  { key: "menunggu_dp", label: "Menunggu DP" },
  { key: "dp_dibayar", label: "DP Dibayar" },
  { key: "desain", label: "Proses Desain" },
  { key: "cetak", label: "Proses Cetak" },
  { key: "finishing", label: "Finishing" },
  { key: "pengiriman", label: "Pengiriman" },
  { key: "selesai", label: "Selesai" },
];
export const stageIndex = (k) => STAGES.findIndex((s) => s.key === k);

export const PAY_LABEL = { belum_bayar: "Belum Bayar", dp: "DP Terbayar", lunas: "Lunas" };

export const FONTS = [
  "Playfair Display", "Lora", "Merriweather", "Cormorant Garamond", "Amiri",
  "Cinzel", "Poppins", "Montserrat", "Dancing Script", "Great Vibes",
];

export const portalUrl = () => `${window.location.origin}/pembeli/masuk`;

export const BANK_PRESETS = [
  { bank: "BCA", logo: "/images/payment/bca.png" },
  { bank: "Mandiri", logo: "/images/payment/mandiri.png" },
  { bank: "BNI", logo: "/images/payment/bni.png" },
  { bank: "BRI", logo: "/images/payment/bri.png" },
  { bank: "DANA", logo: "/images/payment/dana.png" },
  { bank: "GoPay", logo: "/images/payment/gopay.png" },
  { bank: "QRIS", logo: "/images/payment/qris.png" },
];

export const bankText = (s) => (s?.bank_accounts || []).map((a) => `${a.bank} ${a.account_number} a.n. ${a.account_name}`).join(" / ");
