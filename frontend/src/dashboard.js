// src/Dashboard.js
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { useEffect, useState } from "react";
import { Bar, Line } from "react-chartjs-2";
import { useNavigate, Link } from "react-router-dom";
import "./Dashboard.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notifications, setNotifications] = useState([
    "New order received",
    "Low stock alert: Chair",
    "Payment successful"
  ]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    fetch("http://localhost:5000/api/dashboard/stats", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        console.log("Failed to load dashboard data", err);
        setLoading(false);
      });
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (loading || !stats) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }

  const barData = {
    labels: ["Total Products", "Low Stock", "Pending Orders"],
    datasets: [
      {
        label: "Inventory Overview",
        data: [stats.totalProducts, stats.lowStockItems, stats.pendingOrders],
        backgroundColor: ["#3498db", "#e74c3c", "#f39c12"],
      },
    ],
  };

  const revenueData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "Revenue Trend",
        data: [5000, 7000, 6500, 8000, 9000, stats.monthlyRevenue],
        borderColor: "#2c3e50",
        backgroundColor: "#2c3e50",
        fill: false,
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="dashboard-container">
      {/* Navbar */}
      <div className="dashboard-nav">
        <h2>Dashboard</h2>
        <Link to="/inventory" className="nav-btn">Inventory</Link>
        <Link to="/cart" className="nav-btn">Cart</Link>
        <Link to="/payment" className="nav-btn">Payment</Link>

        {/* Notification Button */}
        <div className="nav-notification">
          <button onClick={() => alert(notifications.join("\n"))}>🔔</button>
        </div>

        {/* User Profile */}
        <div className="user-profile" onClick={() => setShowProfileMenu(!showProfileMenu)}>
          <img src="https://static.vecteezy.com/system/resources/previews/018/765/757/original/user-profile-icon-in-flat-style-member-avatar-illustration-on-isolated-background-human-permission-sign-business-concept-vector.jpg" alt="user" />
        </div>

        {showProfileMenu && (
          <div className="profile-menu">
            <p><strong>Sushmita Adhikari</strong></p>
            <Link to="/settings">Settings</Link>
            <button onClick={handleLogout}>Logout</button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="dashboard-main">
        <div className="stats-grid">
          <div className="card blue">
            <h3>Total Products</h3>
            <p>{stats.totalProducts}</p>
          </div>
          <div className="card red">
            <h3>Low Stock Items</h3>
            <p>{stats.lowStockItems}</p>
          </div>
          <div className="card orange">
            <h3>Pending Orders</h3>
            <p>{stats.pendingOrders}</p>
          </div>
          <div className="card green">
            <h3>Revenue</h3>
            <p>Rs. {stats.monthlyRevenue}</p>
          </div>
        </div>

        <div className="charts-container">
          <div className="chart-box">
            <Bar data={barData} />
          </div>
          <div className="chart-box">
            <Line data={revenueData} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;