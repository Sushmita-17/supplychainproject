// src/Payment.js
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Payment.css";

function Payment() {
  const navigate = useNavigate();
  const [method, setMethod] = useState("card");

  const handlePay = () => {
    alert(`Payment completed using ${method}`);
    navigate("/dashboard");
  };

  return (
    <div className="payment-container">
      <h2>Payment</h2>
      <div className="payment-methods">
        <label>
          <input type="radio" value="card" checked={method==="card"} onChange={(e)=>setMethod(e.target.value)} />
          Card
        </label>
        <label>
          <input type="radio" value="esewa" checked={method==="esewa"} onChange={(e)=>setMethod(e.target.value)} />
          eSewa
        </label>
        <label>
          <input type="radio" value="bank" checked={method==="bank"} onChange={(e)=>setMethod(e.target.value)} />
          Bank Transfer
        </label>
      </div>
      <button onClick={handlePay}>Pay Now</button>
    </div>
  );
}

export default Payment;