// src/Navbar.js
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const user = {
    name: "Sushmita Adhikari",
    email: "sushmita@example.com"
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/" className="logo">SupplyChainApp</Link>
        <Link to="/dashboard" className="nav-link">Dashboard</Link>
        <Link to="/inventory" className="nav-link">Inventory</Link>
      </div>

      <div className="navbar-right">
        {/* Notifications */}
        <button className="notification-btn">🔔</button>

        {/* User Dropdown */}
        <div className="user-profile" onClick={() => setDropdownOpen(!dropdownOpen)}>
          <span>{user.name}</span> ▼
          {dropdownOpen && (
            <div className="dropdown">
              <p><strong>{user.name}</strong></p>
              <p>{user.email}</p>
              <button className="logout-btn" onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;