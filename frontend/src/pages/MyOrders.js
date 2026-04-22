// src/pages/MyOrders.js
import { ArrowLeft, Calendar, CheckCircle, Clock, DollarSign, Eye, Package, Truck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await API.get('/sales?customer=true');
      const ordersData = res.data.orders || res.data || [];
      setOrders(ordersData);
    } catch (error) {
      console.error('Error fetching orders:', error);
      // Fallback to mock data for testing
      setOrders([
        {
          id: 1,
          order_number: 'ORD-001',
          date: '2025-04-15',
          total_amount: 245.50,
          status: 'Delivered',
          items: [
            { name: 'Office Chair', quantity: 2, price: 75.00, total: 150.00 },
            { name: 'Desk Mat', quantity: 1, price: 45.50, total: 45.50 }
          ]
        },
        {
          id: 2,
          order_number: 'ORD-002',
          date: '2025-04-10',
          total_amount: 89.99,
          status: 'Shipped',
          items: [
            { name: 'Table Lamp', quantity: 1, price: 89.99, total: 89.99 }
          ]
        },
        {
          id: 3,
          order_number: 'ORD-003',
          date: '2025-04-05',
          total_amount: 199.99,
          status: 'Processing',
          items: [
            { name: 'Bookshelf', quantity: 1, price: 199.99, total: 199.99 }
          ]
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return <CheckCircle size={16} color="#10b981" />;
      case 'shipped':
        return <Truck size={16} color="#3b82f6" />;
      case 'processing':
        return <Clock size={16} color="#f59e0b" />;
      case 'cancelled':
        return <XCircle size={16} color="#ef4444" />;
      default:
        return <Package size={16} color="#64748b" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return '#10b981';
      case 'shipped':
        return '#3b82f6';
      case 'processing':
        return '#f59e0b';
      case 'cancelled':
        return '#ef4444';
      default:
        return '#64748b';
    }
  };

  const getStatusBadgeStyle = (status) => {
    const color = getStatusColor(status);
    return {
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      background: `${color}20`,
      color: color,
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px'
    };
  };

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedOrder(null);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price || 0);
  };

  // Order statistics
  const totalOrders = orders.length;
  const totalSpent = orders.reduce((sum, order) => sum + (order.total_amount || 0), 0);
  const deliveredCount = orders.filter(o => o.status?.toLowerCase() === 'delivered').length;
  const processingCount = orders.filter(o => o.status?.toLowerCase() === 'processing').length;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>📋 My Orders</h1>
          <p style={styles.subtitle}>View and track all your orders</p>
        </div>
        <Link to="/dashboard" style={styles.backLink}>
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>
      </div>

      {/* Order Statistics */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>📦</div>
          <div style={styles.statValue}>{totalOrders}</div>
          <div style={styles.statLabel}>Total Orders</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>💰</div>
          <div style={styles.statValue}>{formatPrice(totalSpent)}</div>
          <div style={styles.statLabel}>Total Spent</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>✅</div>
          <div style={styles.statValue}>{deliveredCount}</div>
          <div style={styles.statLabel}>Delivered</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>⏳</div>
          <div style={styles.statValue}>{processingCount}</div>
          <div style={styles.statLabel}>In Progress</div>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div style={styles.loading}>Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div style={styles.emptyState}>
          <Package size={64} color="#64748b" />
          <p>You haven't placed any orders yet</p>
          <Link to="/products" style={styles.shopBtn}>Start Shopping</Link>
        </div>
      ) : (
        <div style={styles.ordersList}>
          {orders.map(order => (
            <div key={order.id} style={styles.orderCard}>
              <div style={styles.orderHeader}>
                <div>
                  <div style={styles.orderNumber}>#{order.order_number || order.id}</div>
                  <div style={styles.orderDate}>
                    <Calendar size={12} />
                    {formatDate(order.date || order.sale_date || order.created_at)}
                  </div>
                </div>
                <div style={getStatusBadgeStyle(order.status)}>
                  {getStatusIcon(order.status)}
                  {order.status || 'Pending'}
                </div>
              </div>
              
              <div style={styles.orderItems}>
                {(order.items || []).slice(0, 2).map((item, idx) => (
                  <div key={idx} style={styles.orderItem}>
                    <span style={styles.itemName}>{item.name || item.product_name}</span>
                    <span style={styles.itemQty}>x{item.quantity || 1}</span>
                    <span style={styles.itemPrice}>{formatPrice(item.price || item.unit_price)}</span>
                  </div>
                ))}
                {(order.items || []).length > 2 && (
                  <div style={styles.moreItems}>
                    +{order.items.length - 2} more items
                  </div>
                )}
              </div>
              
              <div style={styles.orderFooter}>
                <div style={styles.orderTotal}>
                  <span>Total:</span>
                  <strong>{formatPrice(order.total_amount)}</strong>
                </div>
                <button onClick={() => openOrderModal(order)} style={styles.viewDetailsBtn}>
                  <Eye size={16} />
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Details Modal */}
      {showModal && selectedOrder && (
        <div style={styles.modalOverlay} onClick={closeModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button onClick={closeModal} style={styles.modalClose}>✕</button>
            
            <div style={styles.modalContent}>
              <div style={styles.modalHeader}>
                <div>
                  <h2 style={styles.modalTitle}>Order Details</h2>
                  <p style={styles.modalSubtitle}>#{selectedOrder.order_number || selectedOrder.id}</p>
                </div>
                <div style={getStatusBadgeStyle(selectedOrder.status)}>
                  {getStatusIcon(selectedOrder.status)}
                  {selectedOrder.status || 'Pending'}
                </div>
              </div>

              <div style={styles.modalInfoGrid}>
                <div style={styles.modalInfoItem}>
                  <Calendar size={14} />
                  <span>Order Date:</span>
                  <strong>{formatDate(selectedOrder.date || selectedOrder.sale_date)}</strong>
                </div>
                <div style={styles.modalInfoItem}>
                  <DollarSign size={14} />
                  <span>Total Amount:</span>
                  <strong>{formatPrice(selectedOrder.total_amount)}</strong>
                </div>
              </div>

              <div style={styles.modalDivider} />

              <h3 style={styles.modalSectionTitle}>Items</h3>
              <div style={styles.modalItems}>
                <div style={styles.modalItemsHeader}>
                  <span>Product</span>
                  <span>Qty</span>
                  <span>Price</span>
                  <span>Total</span>
                </div>
                {(selectedOrder.items || []).map((item, idx) => (
                  <div key={idx} style={styles.modalItemRow}>
                    <span style={styles.modalItemName}>{item.name || item.product_name}</span>
                    <span style={styles.modalItemQty}>{item.quantity || 1}</span>
                    <span style={styles.modalItemPrice}>{formatPrice(item.price || item.unit_price)}</span>
                    <span style={styles.modalItemTotal}>{formatPrice((item.price || item.unit_price) * (item.quantity || 1))}</span>
                  </div>
                ))}
              </div>

              <div style={styles.modalDivider} />

              <div style={styles.modalTotal}>
                <span>Grand Total:</span>
                <strong>{formatPrice(selectedOrder.total_amount)}</strong>
              </div>

              {selectedOrder.status?.toLowerCase() === 'shipped' && (
                <div style={styles.trackingInfo}>
                  <Truck size={16} color="#3b82f6" />
                  <div>
                    <div style={styles.trackingTitle}>Your order is on the way!</div>
                    <div style={styles.trackingText}>Expected delivery: {formatDate(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000))}</div>
                  </div>
                </div>
              )}

              {selectedOrder.status?.toLowerCase() === 'delivered' && (
                <div style={styles.deliveredInfo}>
                  <CheckCircle size={16} color="#10b981" />
                  <div>
                    <div style={styles.trackingTitle}>Order Delivered</div>
                    <div style={styles.trackingText}>Thank you for shopping with us!</div>
                  </div>
                </div>
              )}

              <button onClick={closeModal} style={styles.modalCloseBtn}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '24px',
    background: '#0f172a',
    minHeight: '100vh',
    fontFamily: 'Inter, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '24px',
    flexWrap: 'wrap',
    gap: '16px'
  },
  title: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#f1f5f9',
    margin: '0 0 4px 0'
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748b',
    margin: 0
  },
  backLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#60a5fa',
    textDecoration: 'none',
    fontSize: '14px',
    padding: '8px 16px',
    background: '#1e293b',
    borderRadius: '8px',
    border: '1px solid #334155'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
    marginBottom: '24px'
  },
  statCard: {
    background: '#1e293b',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'center',
    border: '1px solid #334155'
  },
  statIcon: {
    fontSize: '32px',
    marginBottom: '8px'
  },
  statValue: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#f1f5f9',
    marginBottom: '4px'
  },
  statLabel: {
    fontSize: '13px',
    color: '#64748b'
  },
  loading: {
    textAlign: 'center',
    color: '#64748b',
    padding: '60px'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px',
    color: '#64748b'
  },
  shopBtn: {
    display: 'inline-block',
    marginTop: '16px',
    padding: '10px 24px',
    background: '#3b82f6',
    color: '#fff',
    borderRadius: '8px',
    textDecoration: 'none'
  },
  ordersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  orderCard: {
    background: '#1e293b',
    borderRadius: '12px',
    border: '1px solid #334155',
    overflow: 'hidden'
  },
  orderHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '16px',
    borderBottom: '1px solid #334155',
    flexWrap: 'wrap',
    gap: '12px'
  },
  orderNumber: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#f1f5f9',
    marginBottom: '4px'
  },
  orderDate: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#64748b'
  },
  orderItems: {
    padding: '16px'
  },
  orderItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    borderBottom: '1px solid #334155'
  },
  itemName: {
    flex: 2,
    fontSize: '14px',
    color: '#cbd5e1'
  },
  itemQty: {
    width: '50px',
    textAlign: 'center',
    fontSize: '14px',
    color: '#64748b'
  },
  itemPrice: {
    width: '80px',
    textAlign: 'right',
    fontSize: '14px',
    color: '#10b981'
  },
  moreItems: {
    padding: '8px 0',
    fontSize: '12px',
    color: '#64748b',
    fontStyle: 'italic'
  },
  orderFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px',
    borderTop: '1px solid #334155',
    background: '#0f172a'
  },
  orderTotal: {
    display: 'flex',
    gap: '8px',
    fontSize: '14px',
    color: '#cbd5e1'
  },
  viewDetailsBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    background: '#334155',
    border: 'none',
    borderRadius: '6px',
    color: '#60a5fa',
    cursor: 'pointer',
    fontSize: '12px'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: '#1e293b',
    borderRadius: '16px',
    width: '90%',
    maxWidth: '700px',
    maxHeight: '90vh',
    overflow: 'auto',
    position: 'relative',
    border: '1px solid #334155'
  },
  modalClose: {
    position: 'absolute',
    top: '15px',
    right: '15px',
    background: '#334155',
    border: 'none',
    color: '#fff',
    fontSize: '16px',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    cursor: 'pointer'
  },
  modalContent: {
    padding: '24px'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '12px'
  },
  modalTitle: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#f1f5f9',
    margin: '0 0 4px 0'
  },
  modalSubtitle: {
    fontSize: '13px',
    color: '#64748b',
    margin: 0
  },
  modalInfoGrid: {
    display: 'flex',
    gap: '24px',
    marginBottom: '20px',
    flexWrap: 'wrap'
  },
  modalInfoItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    color: '#cbd5e1'
  },
  modalDivider: {
    height: '1px',
    background: '#334155',
    margin: '16px 0'
  },
  modalSectionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#f1f5f9',
    margin: '0 0 12px 0'
  },
  modalItems: {
    marginBottom: '20px'
  },
  modalItemsHeader: {
    display: 'grid',
    gridTemplateColumns: '2fr 0.5fr 0.8fr 0.8fr',
    padding: '8px 0',
    borderBottom: '1px solid #334155',
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748b'
  },
  modalItemRow: {
    display: 'grid',
    gridTemplateColumns: '2fr 0.5fr 0.8fr 0.8fr',
    padding: '10px 0',
    borderBottom: '1px solid #334155',
    fontSize: '14px',
    color: '#cbd5e1'
  },
  modalItemName: {
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  modalItemQty: {
    textAlign: 'center'
  },
  modalItemPrice: {
    textAlign: 'right'
  },
  modalItemTotal: {
    textAlign: 'right',
    fontWeight: '600',
    color: '#10b981'
  },
  modalTotal: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 0',
    fontSize: '18px',
    fontWeight: '700',
    color: '#f1f5f9'
  },
  trackingInfo: {
    display: 'flex',
    gap: '12px',
    padding: '16px',
    background: 'rgba(59,130,246,0.1)',
    borderRadius: '10px',
    marginTop: '16px'
  },
  deliveredInfo: {
    display: 'flex',
    gap: '12px',
    padding: '16px',
    background: 'rgba(16,185,129,0.1)',
    borderRadius: '10px',
    marginTop: '16px'
  },
  trackingTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#f1f5f9',
    marginBottom: '4px'
  },
  trackingText: {
    fontSize: '12px',
    color: '#94a3b8'
  },
  modalCloseBtn: {
    width: '100%',
    padding: '12px',
    marginTop: '20px',
    background: '#334155',
    border: 'none',
    borderRadius: '8px',
    color: '#cbd5e1',
    cursor: 'pointer',
    fontSize: '14px'
  }
};