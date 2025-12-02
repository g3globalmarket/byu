import { Routes, Route, Link, Navigate } from "react-router-dom";
import PublicBuyRequest from "./pages/PublicBuyRequest";
import PublicBuyRequestForm from "./pages/PublicBuyRequestForm";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import GuidePage from "./pages/GuidePage";
import LoginPage from "./pages/LoginPage";
import MyRequestsPage from "./pages/MyRequestsPage";
import { adminAuth } from "./utils/adminAuth";
import "./App.css";

// Protected route component
const ProtectedAdminRoute = ({ children }: { children: React.ReactNode }) => {
  if (!adminAuth.isAuthenticated()) {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
};

function App() {
  return (
    <div className="App">
      <nav className="navbar">
        <div className="nav-container">
          <Link to="/" className="nav-logo">
            전자제품 매입 서비스
          </Link>
          <div className="nav-links">
            <Link to="/">매입 신청</Link>
            <Link to="/guide">매입 안내</Link>
            <Link to="/my-requests">내 신청 내역</Link>
            <Link to="/admin">관리자</Link>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<PublicBuyRequest />} />
          <Route path="/sell" element={<PublicBuyRequest />} />
          <Route path="/sell/new" element={<PublicBuyRequestForm />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/my-requests" element={<MyRequestsPage />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedAdminRoute>
                <AdminDashboard />
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
