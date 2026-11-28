import { Link, useNavigate, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { LoginCard } from "@/components/LoginCard";
import { api, errMsg, TOKENS } from "@/lib/api";

export default function BuyerLogin() {
  const navigate = useNavigate();
  if (localStorage.getItem(TOKENS.buyer)) return <Navigate to="/pembeli" replace />;
  const onSubmit = async (username, password) => {
    try {
      const { data } = await api.post("/buyer/login", { username, password });
      localStorage.setItem(TOKENS.buyer, data.token);
      toast.success(`Selamat datang, ${data.buyer.name}`);
      navigate("/pembeli");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <LoginCard testid="buyer-login-page" eyebrow="Portal Pembeli" title="Lacak pesanan buku Anda" image="/images/books2.jpg"
      desc="Masuk dengan username yang Anda terima saat memesan. Password adalah nomor pesanan Anda (contoh: RP2611281234)."
      userLabel="Username" passLabel="Nomor pesanan" onSubmit={onSubmit}
      footer={<p className="text-sm text-ink-600">Belum punya pesanan? <Link to="/pesan" className="font-semibold text-terracotta-700" data-testid="buyer-login-order-link">Pesan buku sekarang</Link></p>} />
  );
}
