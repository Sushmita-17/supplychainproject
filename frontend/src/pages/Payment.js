// src/pages/Payments.js
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CreditCard, 
  Wallet, 
  Building2, 
  ArrowLeft, 
  CheckCircle, 
  AlertCircle,
  Shield,
  Truck,
  Clock,
  Banknote,
  Smartphone,
  Lock
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../utils/api';

export default function Payments() {
  const navigate = useNavigate();
  const [amount, setAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('cash');
  const [cartItems, setCartItems] = useState([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    email: '',
    phone: ''
  });

  useEffect(() => {
    const checkoutAmount = sessionStorage.getItem('checkoutAmount');
    const checkoutItems = sessionStorage.getItem('checkoutItems');
    
    if (checkoutAmount) {
      setAmount(parseFloat(checkoutAmount));
    }
    if (checkoutItems) {
      setCartItems(JSON.parse(checkoutItems));
    }

    // Fetch customer info from API
    const fetchCustomerInfo = async () => {
      try {
        const response = await API.get('/auth/me');
        if (response.data) {
          setCustomerInfo({
            name: response.data.username || '',
            email: response.data.email || '',
            phone: response.data.phone || ''
          });
        }
      } catch (error) {
        console.error('Error fetching customer info:', error);
      }
    };
    fetchCustomerInfo();
  }, []);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price || 0);
  };

  const calculateTax = (amount) => amount * 0.10;
  const calculateTotal = (amount) => amount + calculateTax(amount);

  // Cash Payment
  const handleCashPayment = async () => {
    if (amount <= 0) {
      toast.error('Invalid amount');
      return;
    }
    
    setLoading(true);
    try {
      const response = await API.post('/payments/cash', {
        amount: calculateTotal(amount),
        description: 'Cart purchase',
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone
      });
      
      if (response.data.success) {
        toast.success('Payment successful! Order confirmed.');
        sessionStorage.removeItem('checkoutAmount');
        sessionStorage.removeItem('checkoutItems');
        setTimeout(() => navigate('/my-orders'), 1500);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  // eSewa Payment
  const handleEsewaPayment = async () => {
    if (amount <= 0) {
      toast.error('Invalid amount');
      return;
    }
    
    setLoading(true);
    const toastId = toast.loading('Connecting to eSewa...');
    
    try {
      const response = await API.post('/payments/esewa/initiate', {
        amount: amount,
        description: `Purchase of ${cartItems.length} items`,
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone
      });
      
      if (response.data.success) {
        toast.success('Redirecting to eSewa...', { id: toastId });
        
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = response.data.esewa_url;
        form.style.display = 'none';
        
        Object.entries(response.data.form_data).forEach(([key, value]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = value;
          form.appendChild(input);
        });
        
        document.body.appendChild(form);
        form.submit();
      } else {
        toast.error('Failed to initiate eSewa payment', { id: toastId });
      }
    } catch (error) {
      console.error('eSewa error:', error);
      toast.error(error.response?.data?.error || 'Failed to connect to eSewa', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  // Khalti Payment
  const handleKhaltiPayment = async () => {
    if (amount <= 0) {
      toast.error('Invalid amount');
      return;
    }
    
    setLoading(true);
    const toastId = toast.loading('Connecting to Khalti...');
    
    try {
      const response = await API.post('/payments/khalti/initiate', {
        amount: amount,
        description: `Purchase of ${cartItems.length} items`,
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone
      });
      
      if (response.data.success) {
        toast.success('Redirecting to Khalti...', { id: toastId });
        window.location.href = response.data.payment_url;
      } else {
        toast.error('Failed to initiate Khalti payment', { id: toastId });
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to connect to Khalti', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const paymentMethods = [
    {
      id: 'esewa',
      name: 'eSewa',
      icon: <Smartphone size={28} />,
      description: 'Pay with eSewa digital wallet',
      features: ['Instant payment', 'No extra fee', 'Mobile banking'],
      action: handleEsewaPayment,
      color: '#3b82f6',
      bgColor: 'rgba(59, 130, 246, 0.1)',
      logo: 'https://esewa.com.np/common/images/esewa_logo.png'
    },
    {
      id: 'khalti',
      name: 'Khalti',
      icon: <Wallet size={28} />,
      description: 'Pay with Khalti wallet',
      features: ['Quick checkout', 'Rewards points', 'Secure payment'],
      action: handleKhaltiPayment,
      color: '#8b5cf6',
      bgColor: 'rgba(139, 92, 246, 0.1)'
    },
    {
      id: 'cash',
      name: 'Cash on Delivery',
      icon: <Banknote size={28} />,
      description: 'Pay when you receive your order',
      features: ['Pay at delivery', 'Inspect before pay', 'No online payment'],
      action: handleCashPayment,
      color: '#10b981',
      bgColor: 'rgba(16, 185, 129, 0.1)'
    }
  ];

  const currentMethod = paymentMethods.find(m => m.id === selectedMethod);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => navigate('/inventory')} style={styles.backBtn}>
          <ArrowLeft size={18} /> Back to Inventory
        </button>
        <div style={styles.steps}>
          <div style={styles.step}>Cart</div>
          <div style={styles.stepLine}>—</div>
          <div style={{ ...styles.step, ...styles.stepActive }}>Payment</div>
          <div style={styles.stepLine}>—</div>
          <div style={styles.step}>Confirmation</div>
        </div>
      </div>

      <div style={styles.content}>
        {/* Left Column - Order Summary */}
        <div style={styles.leftColumn}>
          <div style={styles.summaryCard}>
            <h2 style={styles.summaryTitle}>Order Summary</h2>
            
            {/* Items */}
            <div style={styles.itemsList}>
              {cartItems.slice(0, 4).map((item, idx) => (
                <div key={idx} style={styles.summaryItem}>
                  <div style={styles.itemInfo}>
                    <span style={styles.itemName}>{item.name}</span>
                    <span style={styles.itemQty}>x {item.quantity}</span>
                  </div>
                  <span style={styles.itemPrice}>{formatPrice(item.subtotal)}</span>
                </div>
              ))}
              {cartItems.length > 4 && (
                <div style={styles.moreItems}>+{cartItems.length - 4} more items</div>
              )}
            </div>

            <div style={styles.divider}></div>

            {/* Price Breakdown */}
            <div style={styles.priceBreakdown}>
              <div style={styles.priceRow}>
                <span>Subtotal</span>
                <span>{formatPrice(amount)}</span>
              </div>
              <div style={styles.priceRow}>
                <span>Shipping Fee</span>
                <span style={{ color: '#10b981' }}>Free</span>
              </div>
              <div style={styles.priceRow}>
                <span>Tax (10% VAT)</span>
                <span>{formatPrice(calculateTax(amount))}</span>
              </div>
            </div>

            <div style={styles.divider}></div>

            <div style={styles.totalRow}>
              <span style={styles.totalLabel}>Total Amount</span>
              <span style={styles.totalAmount}>{formatPrice(calculateTotal(amount))}</span>
            </div>

            {/* Delivery Info */}
            <div style={styles.deliveryInfo}>
              <div style={styles.deliveryIcon}>
                <Truck size={16} />
              </div>
              <div>
                <div style={styles.deliveryTitle}>Free Delivery</div>
                <div style={styles.deliveryText}>Estimated delivery: 3-5 business days</div>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div style={styles.customerCard}>
            <h3 style={styles.customerTitle}>Delivery Address</h3>
            <div style={styles.customerInfo}>
              <p><strong>{customerInfo.name || 'Guest User'}</strong></p>
              <p>{customerInfo.email || 'Not provided'}</p>
              <p>{customerInfo.phone || 'Not provided'}</p>
            </div>
          </div>
        </div>

        {/* Right Column - Payment Methods */}
        <div style={styles.rightColumn}>
          <div style={styles.paymentCard}>
            <h2 style={styles.paymentTitle}>Select Payment Method</h2>
            
            {/* Payment Method Tabs */}
            <div style={styles.methodTabs}>
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  style={{
                    ...styles.methodTab,
                    ...(selectedMethod === method.id ? { ...styles.methodTabActive, borderBottomColor: method.color, color: method.color } : {})
                  }}
                >
                  <div style={styles.methodTabIcon}>{method.icon}</div>
                  <span>{method.name}</span>
                </button>
              ))}
            </div>

            {/* Selected Method Details */}
            {currentMethod && (
              <div style={{ ...styles.methodDetails, background: currentMethod.bgColor, borderColor: currentMethod.color }}>
                <div style={styles.methodHeader}>
                  <div style={{ ...styles.methodIconLarge, color: currentMethod.color }}>
                    {currentMethod.icon}
                  </div>
                  <div>
                    <div style={styles.methodNameLarge}>{currentMethod.name}</div>
                    <div style={styles.methodDescLarge}>{currentMethod.description}</div>
                  </div>
                </div>

                <div style={styles.featuresList}>
                  {currentMethod.features.map((feature, idx) => (
                    <div key={idx} style={styles.featureItem}>
                      <CheckCircle size={14} color={currentMethod.color} />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                {selectedMethod === 'esewa' && (
                  <div style={styles.testCredentials}>
                    <p style={styles.testTitle}>🔧 Test Credentials</p>
                    <p>ID: <strong>9806800001</strong> | Password: <strong>Nepal@123</strong></p>
                    <p>Token: <strong>123456</strong> | MPIN: <strong>1122</strong></p>
                  </div>
                )}

                <button
                  onClick={currentMethod.action}
                  disabled={loading}
                  style={{
                    ...styles.payBtn,
                    background: currentMethod.color
                  }}
                >
                  {loading ? (
                    <>
                      <div style={styles.spinner}></div>
                      Processing...
                    </>
                  ) : (
                    `Pay ${formatPrice(calculateTotal(amount))} with ${currentMethod.name}`
                  )}
                </button>
              </div>
            )}

            {/* Security Badge */}
            <div style={styles.securityBadge}>
              <Lock size={14} />
              <span>Secure payment gateway</span>
              <Shield size={14} />
            </div>
          </div>

          {/* Guarantee Cards */}
          <div style={styles.guaranteeGrid}>
            <div style={styles.guaranteeCard}>
              <Clock size={20} color="#10b981" />
              <span>30-Day Return</span>
            </div>
            <div style={styles.guaranteeCard}>
              <Shield size={20} color="#10b981" />
              <span>100% Secure</span>
            </div>
            <div style={styles.guaranteeCard}>
              <Truck size={20} color="#10b981" />
              <span>Free Shipping</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// eSewa Success Callback Component
export function EsewaSuccess() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const encodedData = urlParams.get('data');
        
        if (encodedData) {
          const response = await API.post('/payments/esewa/verify', { encoded_data: encodedData });
          
          if (response.data.success && response.data.status === 'COMPLETE') {
            setStatus('success');
            setMessage('Your payment has been confirmed!');
            sessionStorage.removeItem('checkoutAmount');
            sessionStorage.removeItem('checkoutItems');
            setTimeout(() => navigate('/my-orders'), 3000);
          } else {
            setStatus('failed');
            setMessage(response.data.status || 'Payment verification failed');
          }
        }
      } catch (error) {
        setStatus('failed');
        setMessage(error.response?.data?.error || 'Verification failed');
      }
    };
    
    verifyPayment();
  }, [navigate]);

  return (
    <div style={styles.callbackContainer}>
      {status === 'verifying' && (
        <>
          <div style={styles.spinnerLarge}></div>
          <h2>Verifying Payment...</h2>
          <p>Please wait while we confirm your transaction</p>
        </>
      )}
      {status === 'success' && (
        <>
          <CheckCircle size={64} color="#10b981" />
          <h2 style={{ color: '#10b981' }}>Payment Successful!</h2>
          <p>{message}</p>
          <button onClick={() => navigate('/my-orders')} style={styles.callbackBtn}>View Orders</button>
        </>
      )}
      {status === 'failed' && (
        <>
          <AlertCircle size={64} color="#ef4444" />
          <h2 style={{ color: '#ef4444' }}>Payment Failed</h2>
          <p>{message}</p>
          <button onClick={() => navigate('/payments')} style={styles.callbackBtn}>Try Again</button>
        </>
      )}
    </div>
  );
}

// eSewa Failure Callback Component
export function EsewaFailure() {
  const navigate = useNavigate();
  
  return (
    <div style={styles.callbackContainer}>
      <AlertCircle size={64} color="#ef4444" />
      <h2 style={{ color: '#ef4444' }}>Payment Cancelled</h2>
      <p>You cancelled the payment process</p>
      <button onClick={() => navigate('/payments')} style={styles.callbackBtn}>Return to Checkout</button>
    </div>
  );
}

// Khalti Callback Component
export function KhaltiCallback() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying');

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const pidx = urlParams.get('pidx');
    
    if (pidx) {
      verifyKhaltiPayment(pidx);
    }
  }, []);

  const verifyKhaltiPayment = async (pidx) => {
    try {
      const response = await API.post('/payments/khalti/verify', { pidx });
      
      if (response.data.success && response.data.status === 'Completed') {
        setStatus('success');
        sessionStorage.removeItem('checkoutAmount');
        sessionStorage.removeItem('checkoutItems');
        setTimeout(() => navigate('/my-orders'), 2000);
      } else {
        setStatus('failed');
      }
    } catch (error) {
      setStatus('failed');
    }
  };

  return (
    <div style={styles.callbackContainer}>
      {status === 'verifying' && (
        <>
          <div style={styles.spinnerLarge}></div>
          <h2>Verifying Payment...</h2>
        </>
      )}
      {status === 'success' && (
        <>
          <CheckCircle size={64} color="#10b981" />
          <h2 style={{ color: '#10b981' }}>Payment Successful!</h2>
          <button onClick={() => navigate('/my-orders')} style={styles.callbackBtn}>View Orders</button>
        </>
      )}
      {status === 'failed' && (
        <>
          <AlertCircle size={64} color="#ef4444" />
          <h2 style={{ color: '#ef4444' }}>Payment Failed</h2>
          <button onClick={() => navigate('/payments')} style={styles.callbackBtn}>Try Again</button>
        </>
      )}
    </div>
  );
}

// Styles
const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    padding: '24px'
  },
  header: {
    maxWidth: '1200px',
    margin: '0 auto 32px auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px'
  },
  backBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid #334155',
    padding: '10px 20px',
    borderRadius: '10px',
    color: '#94a3b8',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'all 0.2s'
  },
  steps: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: '#1e293b',
    padding: '10px 20px',
    borderRadius: '40px',
    border: '1px solid #334155'
  },
  step: {
    fontSize: '13px',
    color: '#64748b'
  },
  stepActive: {
    color: '#3b82f6',
    fontWeight: '600'
  },
  stepLine: {
    color: '#334155'
  },
  content: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: '1fr 1.2fr',
    gap: '24px'
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  rightColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  summaryCard: {
    background: '#1e293b',
    borderRadius: '20px',
    padding: '24px',
    border: '1px solid #334155'
  },
  summaryTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#f1f5f9',
    marginBottom: '20px'
  },
  itemsList: {
    marginBottom: '16px'
  },
  summaryItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px 0',
    borderBottom: '1px solid #334155'
  },
  itemInfo: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center'
  },
  itemName: {
    color: '#cbd5e1',
    fontSize: '14px'
  },
  itemQty: {
    color: '#64748b',
    fontSize: '12px'
  },
  itemPrice: {
    color: '#f1f5f9',
    fontWeight: '500',
    fontSize: '14px'
  },
  moreItems: {
    color: '#64748b',
    fontSize: '12px',
    marginTop: '8px',
    textAlign: 'center'
  },
  divider: {
    height: '1px',
    background: '#334155',
    margin: '16px 0'
  },
  priceBreakdown: {
    marginBottom: '16px'
  },
  priceRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    color: '#94a3b8',
    fontSize: '14px'
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '8px'
  },
  totalLabel: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#f1f5f9'
  },
  totalAmount: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#10b981'
  },
  deliveryInfo: {
    display: 'flex',
    gap: '12px',
    marginTop: '20px',
    padding: '12px',
    background: 'rgba(16, 185, 129, 0.1)',
    borderRadius: '12px',
    border: '1px solid rgba(16, 185, 129, 0.2)'
  },
  deliveryIcon: {
    color: '#10b981'
  },
  deliveryTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#10b981'
  },
  deliveryText: {
    fontSize: '11px',
    color: '#64748b'
  },
  customerCard: {
    background: '#1e293b',
    borderRadius: '20px',
    padding: '20px',
    border: '1px solid #334155'
  },
  customerTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: '12px'
  },
  customerInfo: {
    color: '#cbd5e1',
    fontSize: '13px',
    lineHeight: '1.6'
  },
  paymentCard: {
    background: '#1e293b',
    borderRadius: '20px',
    padding: '24px',
    border: '1px solid #334155'
  },
  paymentTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#f1f5f9',
    marginBottom: '20px'
  },
  methodTabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
    borderBottom: '1px solid #334155',
    paddingBottom: '12px'
  },
  methodTab: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 20px',
    background: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    color: '#94a3b8',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  methodTabActive: {
    borderBottom: '2px solid',
    color: '#3b82f6'
  },
  methodTabIcon: {
    display: 'flex',
    alignItems: 'center'
  },
  methodDetails: {
    padding: '24px',
    borderRadius: '16px',
    border: '1px solid',
    marginBottom: '20px'
  },
  methodHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '20px'
  },
  methodIconLarge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '56px',
    height: '56px',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: '28px'
  },
  methodNameLarge: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#f1f5f9'
  },
  methodDescLarge: {
    fontSize: '13px',
    color: '#64748b',
    marginTop: '4px'
  },
  featuresList: {
    display: 'flex',
    gap: '16px',
    marginBottom: '20px',
    flexWrap: 'wrap'
  },
  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#94a3b8'
  },
  testCredentials: {
    background: 'rgba(0,0,0,0.2)',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '11px',
    color: '#64748b'
  },
  testTitle: {
    fontSize: '11px',
    fontWeight: '600',
    marginBottom: '6px',
    color: '#94a3b8'
  },
  payBtn: {
    width: '100%',
    padding: '16px',
    border: 'none',
    borderRadius: '12px',
    color: '#fff',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    transition: 'all 0.2s'
  },
  spinner: {
    width: '18px',
    height: '18px',
    border: '2px solid rgba(255,255,255,0.3)',
    borderTop: '2px solid #fff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  securityBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '12px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: '12px',
    fontSize: '12px',
    color: '#64748b'
  },
  guaranteeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px'
  },
  guaranteeCard: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '12px',
    background: '#1e293b',
    borderRadius: '12px',
    border: '1px solid #334155',
    fontSize: '12px',
    color: '#94a3b8'
  },
  callbackContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#0f172a',
    color: '#f1f5f9',
    textAlign: 'center',
    gap: '20px',
    padding: '24px'
  },
  spinnerLarge: {
    width: '48px',
    height: '48px',
    border: '4px solid #334155',
    borderTop: '4px solid #3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  callbackBtn: {
    marginTop: '20px',
    padding: '12px 28px',
    background: '#3b82f6',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    fontWeight: '600',
    cursor: 'pointer'
  }
};

// Add animation to document
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);