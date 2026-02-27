// src/Cart.js
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import "./Cart.css";

const sampleCart = [
  { id: 1, name: "Chair", price: 1500, quantity: 1 },
  { id: 2, name: "Table", price: 3000, quantity: 1 },
];

function Cart() {
  const [cartItems, setCartItems] = useState(sampleCart);
  const navigate = useNavigate();

  const total = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <div className="cart-container">
      <h2>Cart</h2>
      {cartItems.length === 0 && <p>Cart is empty</p>}
      {cartItems.map((item) => (
        <div key={item.id} className="cart-item">
          <p>{item.name} x {item.quantity}</p>
          <p>Rs. {item.price * item.quantity}</p>
        </div>
      ))}
      <h3>Total: Rs. {total}</h3>
      <button onClick={() => navigate("/payment")}>Proceed to Payment</button>
    </div>
  );
}

export default Cart;