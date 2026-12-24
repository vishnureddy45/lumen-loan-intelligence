import {
  BookText,
  ExternalLink,
  FileStack,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useStore } from "./store/AppStore";
import Dashboard from "./pages/Dashboard";
import NewApplication from "./pages/NewApplication";
import Processing from "./pages/Processing";
import ApplicationDetail from "./pages/ApplicationDetail";
import ReviewQueue from "./pages/ReviewQueue";

function Sidebar() {
  const { applications } = useStore();
  const reviewCount = applications.filter((a) => a.status === "IN_REVIEW").length;
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <Sparkles size={20} />
        </div>
        <div>
          <div className="brand-name">Lumen</div>
          <div className="brand-sub">Loan Intelligence</div>
        </div>
      </div>

      <div className="nav-group-label">Workspace</div>
      <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
        <LayoutDashboard size={18} /> Dashboard
      </NavLink>
      <NavLink to="/new" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
        <Plus size={18} /> New Application
      </NavLink>
      <NavLink to="/review" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
        <ShieldCheck size={18} /> Review Queue
        {reviewCount > 0 && <span className="nav-badge">{reviewCount}</span>}
      </NavLink>

      <div className="nav-group-label">Documentation</div>
      <a className="nav-item" href="/project.html" target="_blank" rel="noopener noreferrer">
        <BookText size={18} /> Project Overview
        <ExternalLink size={14} style={{ marginLeft: "auto", opacity: 0.6 }} />
      </a>
      <a className="nav-item" href="/architecture.html" target="_blank" rel="noopener noreferrer">
        <Workflow size={18} /> Architecture
        <ExternalLink size={14} style={{ marginLeft: "auto", opacity: 0.6 }} />
      </a>

      <div className="nav-group-label">Pipeline</div>
      <div className="nav-item" style={{ cursor: "default", color: "var(--text-faint)" }}>
        <FileStack size={18} /> 8-stage engine
      </div>

      <div className="sidebar-footer">
        <strong style={{ color: "var(--text-dim)" }}>Demo build.</strong>
        <br />
        Synthetic data only. All decisions are advisory and require human
        underwriter sign-off.
      </div>
    </aside>
  );
}

export default function App() {
  const navigate = useNavigate();
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/new" element={<NewApplication />} />
          <Route path="/processing/:personaId" element={<Processing />} />
          <Route path="/application/:id" element={<ApplicationDetail />} />
          <Route path="/review" element={<ReviewQueue />} />
          <Route
            path="*"
            element={
              <div className="content">
                <div className="empty">
                  <h2>Page not found</h2>
                  <button className="btn primary" onClick={() => navigate("/")}>
                    Back to dashboard
                  </button>
                </div>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
