// src/Home.js
import { Link } from "react-router-dom";
import "./Home.css";

function Home() {
  return (
    <div className="home-container">
      <div className="home-content">
        <h1>Welcome to the Supply Chain Platform</h1>
        <p>Manage products, suppliers, and orders efficiently.</p>
        <div className="home-buttons">
          <Link to="/login" className="btn login-btn">Login</Link>
          <Link to="/register" className="btn register-btn">Register</Link>
        </div>
      </div>
    </div>
  );
}

export default Home;