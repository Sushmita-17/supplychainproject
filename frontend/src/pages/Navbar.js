// src/Navbar.js
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const menuRef = useRef(null);

  const userRole = user?.role?.toLowerCase() || 'customer';
  const userName = user?.username || user?.full_name || user?.name || 'Guest';
  const userEmail = user?.email || 'user@example.com';
  const userInitial = userName !== 'Guest' ? userName[0].toUpperCase() : 'U';

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    logout();
    navigate('/login');
    setDropdownOpen(false);
  };

  // Role-based menu items
  const getMenuItems = () => {
    const commonItems = [
      { path: '/dashboard', label: 'Dashboard', icon: 'chart' },
    ];

    if (userRole === 'admin') {
      return [
        ...commonItems,
        { path: '/inventory', label: 'Inventory', icon: 'box' },
        { path: '/sales', label: 'Sales', icon: 'dollar' },
        { path: '/purchases', label: 'Purchases', icon: 'cart' },
        { path: '/suppliers', label: 'Suppliers', icon: 'factory' },
        { path: '/customers', label: 'Customers', icon: 'users' },
        { path: '/finance', label: 'Finance', icon: '$' },
        { path: '/reports', label: 'Reports', icon: 'file' },
        { path: '/users', label: 'Users', icon: 'user' },
      ];
    } else if (userRole === 'staff') {
      return [
        ...commonItems,
        { path: '/inventory', label: 'Inventory', icon: 'box' },
        { path: '/sales', label: 'Sales', icon: 'dollar' },
        { path: '/purchases', label: 'Purchases', icon: 'cart' },
        { path: '/suppliers', label: 'Suppliers', icon: 'factory' },
        { path: '/customers', label: 'Customers', icon: 'users' },
        { path: '/reports', label: 'Reports', icon: 'file' },
      ];
    } else if (userRole === 'supplier') {
      return [
        ...commonItems,
        { path: '/my-products', label: 'My Products', icon: 'box' },
        { path: '/purchase-orders', label: 'Purchase Orders', icon: 'cart' },
        { path: '/shipments', label: 'Shipments', icon: 'truck' },
      ];
    } else {
      return [
        ...commonItems,
        { path: '/products', label: 'Shop', icon: 'shop' },
        { path: '/my-orders', label: 'My Orders', icon: 'list' },
        { path: '/cart', label: 'Cart', icon: 'cart' },
      ];
    }
  };

  const menuItems = getMenuItems();

  // Role badge color and icon
  const getRoleStyle = () => {
    switch (userRole) {
      case 'admin':
        return { color: '#dc2626', icon: 'crown', label: 'Admin' };
      case 'staff':
        return { color: '#3b82f6', icon: 'user', label: 'Staff' };
      case 'supplier':
        return { color: '#f59e0b', icon: 'factory', label: 'Supplier' };
      default:
        return { color: '#10b981', icon: 'cart', label: 'Customer' };
    }
  };

  const roleStyle = getRoleStyle();

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Logo */}
        <Link to="/dashboard" className="navbar-logo">
          <span className="logo-icon">chain</span>
          <span className="logo-text">NepalInventory</span>
        </Link>

        {/* Mobile Menu Button */}
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <span className="menu-icon">menu</span>
        </button>

        {/* Navigation Links */}
        <div className={`nav-links ${mobileMenuOpen ? 'active' : ''}`}>
          {menuItems.map((item, index) => (
            <Link
              key={index}
              to={item.path}
              className="nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        {/* Right Section */}
        <div className="navbar-right">
          {/* Notification Button */}
          <button className="notification-btn">
            <span className="notification-icon">bell</span>
            <span className="notification-badge">3</span>
          </button>

          {/* User Profile Dropdown */}
          <div className="user-menu" ref={menuRef}>
            <div
              className="user-profile"
              onMouseDown={(e) => {
                e.stopPropagation();
                setDropdownOpen((prev) => !prev);
              }}
            >
              <div className="user-avatar">{userInitial}</div>
              <div className="user-details">
                <span className="user-name">{userName}</span>
                <span
                  className="user-role"
                  style={{
                    background: roleStyle.color + '20',
                    color: roleStyle.color,
                  }}
                >
                  {roleStyle.icon} {roleStyle.label}
                </span>
              </div>
              <span className={`dropdown-arrow ${dropdownOpen ? 'open' : ''}`}>
                ▼
              </span>
            </div>

            {dropdownOpen && (
              <div className="user-dropdown">
                <div className="dropdown-header">
                  <div className="dropdown-avatar">{userInitial}</div>
                  <div className="dropdown-info">
                    <div className="dropdown-name">{userName}</div>
                    <div className="dropdown-email">{userEmail}</div>
                    <div
                      className="dropdown-role"
                      style={{ color: roleStyle.color }}
                    >
                      {roleStyle.icon} {roleStyle.label}
                    </div>
                  </div>
                </div>
                <div className="dropdown-divider"></div>
                {(userRole === 'admin' || userRole === 'staff') && (
                  <Link
                    to="/settings"
                    className="dropdown-item"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <span className="dropdown-icon">settings</span>
                    <span>Settings</span>
                  </Link>
                )}
                <button className="dropdown-item logout" onClick={handleLogout}>
                  <span className="dropdown-icon">logout</span>
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;


