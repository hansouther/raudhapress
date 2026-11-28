import { useNavigate, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { LoginCard } from "@/components/LoginCard";
import { api, errMsg, TOKENS } from "@/lib/api";

export default function AdminLogin() {
  const navigate = useNavigate();
  if (localStorage.getItem(TOKENS.admin)) return <Navigate to="/admin" replace />;
  const onSubmit = async (username, password) => {
    try {
      const { data } = await api.post("/admin/login", { username, password });
      localStorage.setItem(TOKENS.admin, data.token);
      navigate("/admin");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <LoginCard testid="admin-login-page" eyebrow="Portal Admin" title="Kelola pesanan RaudhaPress" image="/images/hero.jpg"
      desc="Khusus admin. Kelola pesanan, progres produksi, produk, dan pengaturan toko."
      userLabel="Username admin" passLabel="Password" passType="password" onSubmit={onSubmit} />
  );
}
