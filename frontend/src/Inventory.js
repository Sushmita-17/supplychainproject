// src/Inventory.js
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Inventory.css";

const sampleFurniture = [
  { id: 1, name: "Chair", stock: 10, price: 1500, image: "https://via.placeholder.com/100" },
  { id: 2, name: "Table", stock: 5, price: 3000, image: "https://via.placeholder.com/100" },
  { id: 3, name: "Sofa", stock: 2, price: 7000, image: "https://via.placeholder.com/100" },
];

function Inventory() {
  const navigate = useNavigate();
  const [items, setItems] = useState(sampleFurniture);
  const [cart, setCart] = useState([]);

  const handleAddToCart = (item) => {
    setCart([...cart, item]);
  };

  const handleDelete = (id) => {
    setItems(items.filter((i) => i.id !== id));
  };

  const handleView = (item) => {
    alert(`Name: ${item.name}\nStock: ${item.stock}\nPrice: Rs. ${item.price}`);
  };

  return (
    <div className="inventory-container">
      <h2>Inventory</h2>
      <div className="inventory-grid">
        {items.map((item) => (
          <div key={item.id} className={`inventory-card ${item.stock <= 3 ? "low-stock" : ""}`}>
            <img src={item.image} alt={item.name} />
            <h3>{item.name}</h3>
            <p>Stock: {item.stock}</p>
            <p>Price: Rs. {item.price}</p>
            <div className="inventory-actions">
              <button onClick={() => handleView(item)}>View</button>
              <button onClick={() => handleAddToCart(item)}>Add to Cart</button>
              <button onClick={() => handleDelete(item.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <button className="cart-link" onClick={() => navigate("/cart")}>Go to Cart ({cart.length})</button>
    </div>
  );
}

export default Inventory;