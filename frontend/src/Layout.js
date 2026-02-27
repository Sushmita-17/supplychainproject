// src/Layout.js
import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import "./Dashboard.css";

function Layout() {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-mode");
  };

  return (
    <div className="layout-container">
      <div className="sidebar">
        <h2 className="logo">Admin Panel</h2>
        <nav>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/inventory">Inventory</Link>
        </nav>
      </div>

      <div className="main-content">
        <div className="topbar">
          <div className="topbar-right">
            <button onClick={toggleTheme} className="theme-btn">
              Toggle Theme
            </button>
            <div className="profile">
              <span>Sushmita Adhikari</span>
              <div className="dropdown">
                <button onClick={handleLogout}>Logout</button>
                <button>Settings</button>
              </div>
            </div>
          </div>
        </div>

        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default Layout;