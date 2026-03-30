import axios from 'axios';
import { createContext, useEffect, useState } from 'react';

export const InventoryContext = createContext();

export const InventoryProvider = ({ children }) => {
  const [products, setProducts] = useState([]);

    const fetchProducts = () => {
    axios.get('http://localhost:5000/api/products')
      .then(res => setProducts(res.data))
      .catch(err => console.log(err));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return (
    <InventoryContext.Provider value={{ products, setProducts, fetchProducts }}>
      {children}
    </InventoryContext.Provider>
  );
};