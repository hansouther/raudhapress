import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { TOKENS } from "@/lib/api";
import Landing from "@/pages/Landing";
import OrderWizard from "@/pages/OrderWizard";
import OrderSuccess from "@/pages/OrderSuccess";
import BuyerLogin from "@/pages/buyer/BuyerLogin";
import BuyerHome from "@/pages/buyer/BuyerHome";
import BuyerOrder from "@/pages/buyer/BuyerOrder";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminOrderDetail from "@/pages/admin/AdminOrderDetail";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminBuyers from "@/pages/admin/AdminBuyers";
import AdminSettings from "@/pages/admin/AdminSettings";

const Guard = ({ role, children }) =>
  localStorage.getItem(TOKENS[role]) ? children : <Navigate to={role === "admin" ? "/admin/masuk" : "/pembeli/masuk"} replace />;

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/pesan" element={<OrderWizard />} />
        <Route path="/pesan/:productId" element={<OrderWizard />} />
        <Route path="/pesanan/sukses/:num" element={<Guard role="buyer"><OrderSuccess /></Guard>} />
        <Route path="/pembeli/masuk" element={<BuyerLogin />} />
        <Route path="/pembeli" element={<Guard role="buyer"><BuyerHome /></Guard>} />
        <Route path="/pembeli/pesanan/:num" element={<Guard role="buyer"><BuyerOrder /></Guard>} />
        <Route path="/admin/masuk" element={<AdminLogin />} />
        <Route path="/admin" element={<Guard role="admin"><AdminDashboard /></Guard>} />
        <Route path="/admin/pesanan" element={<Guard role="admin"><AdminOrders /></Guard>} />
        <Route path="/admin/pesanan/:id" element={<Guard role="admin"><AdminOrderDetail /></Guard>} />
        <Route path="/admin/produk" element={<Guard role="admin"><AdminProducts /></Guard>} />
        <Route path="/admin/pembeli" element={<Guard role="admin"><AdminBuyers /></Guard>} />
        <Route path="/admin/pengaturan" element={<Guard role="admin"><AdminSettings /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-center" richColors />
    </BrowserRouter>
  );
}

export default App;
