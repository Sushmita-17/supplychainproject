// src/pages/Cart.js
import { ArrowLeft, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import API from '../utils/api';

export default function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      const res = await API.get('/dashboard/cart');
      setCart(res.data.cart || []);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Error fetching cart:', error);
      toast.error('Failed to load cart');
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId, quantity) => {
    try {
      await API.put('/dashboard/cart/update', { product_id: productId, quantity });
      fetchCart();
      toast.success('Cart updated');
    } catch (error) {
      toast.error('Failed to update cart');
    }
  };

  const removeItem = async (productId) => {
    try {
      await API.delete('/dashboard/cart/remove', { data: { product_id: productId } });
      toast.success('Item removed from cart');
      fetchCart();
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    
    setCheckoutLoading(true);
    
    // Store cart total in sessionStorage for payment page
    sessionStorage.setItem('checkoutAmount', total);
    sessionStorage.setItem('checkoutItems', JSON.stringify(cart));
    
    // Redirect to payments page
    navigate('/payments');
    setCheckoutLoading(false);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price || 0);
  };

  if (loading) {
    return <div style={styles.loading}>Loading cart...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>🛒 Shopping Cart</h1>
        <Link to="/products" style={styles.continueShopBtn}>
          <ArrowLeft size={16} /> Continue Shopping
        </Link>
      </div>

      {cart.length === 0 ? (
        <div style={styles.emptyCart}>
          <ShoppingBag size={64} color="#64748b" />
          <p>Your cart is empty</p>
          <Link to="/products" style={styles.shopBtn}>Start Shopping</Link>
        </div>
      ) : (
        <>
          <div style={styles.cartItems}>
            {cart.map(item => (
              <div key={item.id} style={styles.cartItem}>
                <div style={styles.itemInfo}>
                  <span style={styles.itemEmoji}>📦</span>
                  <div>
                    <h3 style={styles.itemName}>{item.name}</h3>
                    <p style={styles.itemPrice}>{formatPrice(item.price)}</p>
                  </div>
                </div>
                
                <div style={styles.itemActions}>
                  <select
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.product_id, parseInt(e.target.value))}
                    style={styles.qtySelect}
                  >
                    {[1,2,3,4,5,6,7,8,9,10].map(q => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                  <div style={styles.itemTotal}>{formatPrice(item.subtotal)}</div>
                  <button onClick={() => removeItem(item.product_id)} style={styles.removeBtn}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          <div style={styles.cartSummary}>
            <div style={styles.summaryRow}>
              <span>Subtotal:</span>
              <span>{formatPrice(total)}</span>
            </div>
            <div style={styles.summaryRow}>
              <span>Shipping:</span>
              <span>Free</span>
            </div>
            <div style={styles.summaryDivider}></div>
            <div style={styles.summaryTotal}>
              <span>Total:</span>
              <span>{formatPrice(total)}</span>
            </div>
            <button 
              onClick={handleCheckout} 
              disabled={checkoutLoading}
              style={styles.checkoutBtn}
            >
              {checkoutLoading ? 'Processing...' : 'Proceed to Checkout →'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '24px', background: '#0f172a', minHeight: '100vh' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' },
  title: { fontSize: '28px', fontWeight: '700', color: '#f1f5f9', margin: 0 },
  continueShopBtn: { display: 'flex', alignItems: 'center', gap: '8px', color: '#60a5fa', textDecoration: 'none', padding: '8px 16px', background: '#1e293b', borderRadius: '8px', border: '1px solid #334155' },
  loading: { textAlign: 'center', color: '#64748b', paddingTop: '60px' },
  emptyCart: { textAlign: 'center', padding: '60px', color: '#64748b' },
  shopBtn: { display: 'inline-block', marginTop: '16px', padding: '10px 20px', background: '#3b82f6', color: '#fff', borderRadius: '8px', textDecoration: 'none' },
  cartItems: { background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', overflow: 'hidden' },
  cartItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid #334155', flexWrap: 'wrap', gap: '16px' },
  itemInfo: { display: 'flex', alignItems: 'center', gap: '16px' },
  itemEmoji: { fontSize: '32px' },
  itemName: { fontSize: '16px', fontWeight: '600', color: '#f1f5f9', margin: 0 },
  itemPrice: { fontSize: '14px', color: '#10b981', margin: '4px 0 0 0' },
  itemActions: { display: 'flex', alignItems: 'center', gap: '16px' },
  qtySelect: { padding: '8px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' },
  itemTotal: { minWidth: '80px', textAlign: 'right', fontWeight: '600', color: '#f1f5f9' },
  removeBtn: { background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' },
  cartSummary: { marginTop: '24px', background: '#1e293b', borderRadius: '12px', padding: '20px', border: '1px solid #334155', maxWidth: '350px', marginLeft: 'auto' },
  summaryRow: { display: 'flex', justifyContent: 'space-between', marginBottom: '12px', color: '#cbd5e1' },
  summaryDivider: { height: '1px', background: '#334155', margin: '12px 0' },
  summaryTotal: { display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontWeight: '700', fontSize: '18px', color: '#f1f5f9' },
  checkoutBtn: { width: '100%', padding: '12px', background: '#10b981', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
};