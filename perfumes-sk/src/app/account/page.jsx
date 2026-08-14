'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Phone, 
  Lock, 
  CheckCircle, 
  Package, 
  Truck, 
  Clock, 
  ChevronRight, 
  RotateCcw, 
  FileText, 
  MessageSquare, 
  LogOut, 
  ShoppingBag,
  MapPin,
  Calendar,
  AlertCircle,
  X,
  Printer,
  Sparkles
} from 'lucide-react';
import { useCart } from '@/lib/CartContext';
import { auth } from '@/lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';

const STATUS_STEPS = [
  { id: 1, label: 'Order Placed', icon: Package },
  { id: 2, label: 'Confirmed', icon: CheckCircle },
  { id: 3, label: 'Shipped', icon: Truck },
  { id: 4, label: 'Out for Delivery', icon: Clock },
  { id: 5, label: 'Delivered', icon: CheckCircle },
];

export default function AccountPage() {
  const { addToCart, setIsCartOpen } = useCart();
  const [step, setStep] = useState('LOGIN'); // 'LOGIN' | 'OTP' | 'DASHBOARD'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'DELIVERED'
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [reorderSuccess, setReorderSuccess] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [confirmationResult, setConfirmationResult] = useState(null);

  // Check stored login on mount
  useEffect(() => {
    const savedPhone = localStorage.getItem('ishaya_user_phone');
    if (savedPhone) {
      setPhone(savedPhone);
      fetchOrders(savedPhone);
    }
  }, []);

  // Helper function to safely initialize or re-initialize RecaptchaVerifier
  const initRecaptchaVerifier = () => {
    if (typeof window === 'undefined') return null;

    const container = document.getElementById('recaptcha-container');
    if (!container) return null;

    if (window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier.clear();
      } catch (e) {
        // Safe catch for already destroyed widgets
      }
      window.recaptchaVerifier = null;
    }

    try {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, container, {
        size: 'invisible',
        callback: () => {
          // reCAPTCHA solved
        },
        'expired-callback': () => {
          if (window.recaptchaVerifier) {
            try {
              window.recaptchaVerifier.clear();
            } catch (e) {}
            window.recaptchaVerifier = null;
          }
        }
      });
      return window.recaptchaVerifier;
    } catch (err) {
      console.error('Error initializing RecaptchaVerifier:', err);
      return null;
    }
  };

  // Setup and cleanup RecaptchaVerifier lifecycle
  useEffect(() => {
    initRecaptchaVerifier();

    return () => {
      if (typeof window !== 'undefined' && window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (e) {}
        window.recaptchaVerifier = null;
      }
    };
  }, []);

  // Timer countdown for OTP resend
  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const formattedPhone = `+91${cleanPhone}`;

    setLoading(true);
    try {
      let appVerifier = window.recaptchaVerifier;
      if (!appVerifier) {
        appVerifier = initRecaptchaVerifier();
      }

      if (!appVerifier) {
        throw new Error('reCAPTCHA container not ready. Please try again.');
      }

      const result = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      setConfirmationResult(result);
      setStep('OTP');
      setResendTimer(30);
    } catch (err) {
      console.error('Failed to send OTP via Firebase:', err);
      // Clear invalid verifier so next retry gets a clean instance
      if (typeof window !== 'undefined' && window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (e) {}
        window.recaptchaVerifier = null;
      }

      setError('Unable to send OTP verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!otp || otp.length < 4) {
      setError('Please enter a valid OTP code.');
      return;
    }

    setLoading(true);
    try {
      if (confirmationResult) {
        await confirmationResult.confirm(otp);
      } else {
        throw new Error('No active verification session found.');
      }
      localStorage.setItem('ishaya_user_phone', phone);
      await fetchOrders(phone);
    } catch (err) {
      console.error('OTP Verification Error:', err);
      setError('Invalid or expired OTP code entered.');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async (userPhone) => {
    setLoading(true);
    try {
      const res = await fetch('/api/user/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: userPhone }),
      });
      const data = await res.json();

      if (data.success) {
        setOrders(data.orders || []);
        setStep('DASHBOARD');
      } else {
        setError(data.error || 'Failed to retrieve orders.');
      }
    } catch (err) {
      setError('Error fetching order records.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ishaya_user_phone');
    setPhone('');
    setOtp('');
    setOrders([]);
    setStep('LOGIN');
  };

  const handleReorder = (orderItems) => {
    if (!orderItems || orderItems.length === 0) return;
    orderItems.forEach((item) => {
      addToCart({
        id: item.productId || item.title,
        title: item.title,
        price: item.price,
        image: item.image,
        quantity: item.quantity || 1,
      });
    });
    setReorderSuccess('Items added to your bag!');
    setTimeout(() => setReorderSuccess(null), 3000);
    setIsCartOpen(true);
  };

  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'ACTIVE') return o.statusStep < 5;
    if (activeTab === 'DELIVERED') return o.statusStep === 5;
    return true;
  });

  return (
    <div style={{ minHeight: '80vh', padding: '40px 16px', background: 'var(--color-bg)' }}>
      <div className="container" style={{ maxWidth: '900px', margin: '0 auto' }}>
        
        {/* ================= HEADER TITLE ================= */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--color-accent)', fontWeight: '600', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px' }}>
            <Sparkles size={16} /> Ishaya Privé Portal
          </div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '32px', color: 'var(--color-primary)', fontWeight: '700' }}>
            {step === 'DASHBOARD' ? 'My Order History' : 'Customer Login'}
          </h1>
          <p style={{ color: '#666', fontSize: '15px', marginTop: '6px' }}>
            {step === 'DASHBOARD'
              ? 'View past purchases, track active shipments & manage your account.'
              : 'Enter your phone number to access your past orders and shipment tracking.'}
          </p>
        </div>

        {/* Persistent reCAPTCHA container to prevent element removal error */}
        <div id="recaptcha-container"></div>

        {/* ================= LOGIN STEP ================= */}
        {step === 'LOGIN' && (
          <div style={{ maxWidth: '440px', margin: '0 auto', background: '#fff', padding: '32px', borderRadius: '16px', border: '1px solid var(--color-border)', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
            <form onSubmit={handleSendOTP}>
              <label style={{ display: 'block', fontWeight: '600', fontSize: '14px', marginBottom: '8px', color: '#333' }}>
                Mobile Number
              </label>
              <div style={{ position: 'relative', marginBottom: '16px' }}>
                <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#888', fontWeight: '500', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Phone size={16} /> +91
                </span>
                <input
                  type="tel"
                  placeholder="Enter 10-digit number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={10}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 14px 12px 75px',
                    borderRadius: '10px',
                    border: '1px solid #ddd',
                    fontSize: '15px',
                    outline: 'none',
                    letterSpacing: '1px'
                  }}
                />
              </div>

              {error && (
                <div style={{ padding: '10px 14px', background: '#fff0f0', border: '1px solid #ffcdd2', borderRadius: '8px', color: '#d32f2f', fontSize: '13px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="magnetic-btn"
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--color-primary)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '600',
                  fontSize: '15px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'opacity 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {loading ? 'Sending OTP...' : 'Get OTP Code'} <ChevronRight size={18} />
              </button>

              <div style={{ marginTop: '20px', padding: '12px', background: '#f8f9fa', borderRadius: '8px', textAlign: 'center', fontSize: '12px', color: '#666' }}>
                Safe & Instant login via phone OTP verification.
              </div>
            </form>
          </div>
        )}

        {/* ================= OTP VERIFICATION STEP ================= */}
        {step === 'OTP' && (
          <div style={{ maxWidth: '440px', margin: '0 auto', background: '#fff', padding: '32px', borderRadius: '16px', border: '1px solid var(--color-border)', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
            <form onSubmit={handleVerifyOTP}>
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <p style={{ fontSize: '14px', color: '#555' }}>
                  Enter the 6-digit OTP code sent to <strong>+91 {phone}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => setStep('LOGIN')}
                  style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline', marginTop: '4px' }}
                >
                  Change Number
                </button>
              </div>

              <div style={{ position: 'relative', marginBottom: '16px' }}>
                <Lock size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 14px 12px 42px',
                    borderRadius: '10px',
                    border: '1px solid #ddd',
                    fontSize: '18px',
                    outline: 'none',
                    letterSpacing: '6px',
                    textAlign: 'center'
                  }}
                />
              </div>


              {error && (
                <div style={{ padding: '10px 14px', background: '#fff0f0', border: '1px solid #ffcdd2', borderRadius: '8px', color: '#d32f2f', fontSize: '13px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--color-primary)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '600',
                  fontSize: '15px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  marginBottom: '16px'
                }}
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>

              <div style={{ textAlign: 'center', fontSize: '13px', color: '#666' }}>
                {resendTimer > 0 ? (
                  <span>Resend code in <strong>{resendTimer}s</strong></span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Resend OTP Code
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ================= DASHBOARD STEP ================= */}
        {step === 'DASHBOARD' && (
          <div>
            {/* User Bar */}
            <div style={{ background: '#fff', padding: '20px 24px', borderRadius: '16px', border: '1px solid var(--color-border)', marginBottom: '24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <div>
                <div style={{ fontSize: '13px', color: '#777', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>
                  Logged in as
                </div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                  <Phone size={18} color="var(--color-accent)" /> +91 {phone}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  onClick={handleLogout}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #ddd',
                    background: '#fff',
                    color: '#555',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            </div>

            {/* Notification toast */}
            {reorderSuccess && (
              <div style={{ padding: '12px 18px', background: '#e8f5e9', border: '1px solid #a5d6a7', color: '#2e7d32', borderRadius: '10px', fontSize: '14px', fontWeight: '600', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle size={18} /> {reorderSuccess}
              </div>
            )}

            {/* Filter Tabs */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid #e0e0e0', paddingBottom: '12px' }}>
              {[
                { key: 'ALL', label: `All Orders (${orders.length})` },
                { key: 'ACTIVE', label: `In Transit (${orders.filter(o => o.statusStep < 5).length})` },
                { key: 'DELIVERED', label: `Delivered (${orders.filter(o => o.statusStep === 5).length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: activeTab === tab.key ? '1px solid var(--color-primary)' : '1px solid transparent',
                    background: activeTab === tab.key ? 'var(--color-primary)' : 'transparent',
                    color: activeTab === tab.key ? '#fff' : '#666',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Empty State */}
            {filteredOrders.length === 0 ? (
              <div style={{ background: '#fff', padding: '48px 24px', borderRadius: '16px', textAlign: 'center', border: '1px solid var(--color-border)' }}>
                <Package size={48} color="#ccc" style={{ marginBottom: '16px' }} />
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-primary)' }}>No Orders Found</h3>
                <p style={{ color: '#777', fontSize: '14px', marginTop: '6px', marginBottom: '20px' }}>
                  You don't have any orders in this view yet.
                </p>
                <Link
                  href="/shop"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 24px',
                    background: 'var(--color-primary)',
                    color: '#fff',
                    borderRadius: '8px',
                    fontWeight: '600',
                    fontSize: '14px',
                    textDecoration: 'none'
                  }}
                >
                  <ShoppingBag size={16} /> Explore Fragrances
                </Link>
              </div>
            ) : (
              /* Orders List */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {filteredOrders.map((order) => (
                  <div
                    key={order._id || order.orderId}
                    style={{
                      background: '#fff',
                      borderRadius: '16px',
                      border: '1px solid var(--color-border)',
                      overflow: 'hidden',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
                    }}
                  >
                    {/* Order Top Header */}
                    <div style={{ padding: '16px 24px', background: '#fafafa', borderBottom: '1px solid #eee', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontWeight: '800', fontSize: '16px', color: 'var(--color-primary)' }}>
                          #{order.orderId}
                        </span>
                        <span style={{ fontSize: '13px', color: '#777', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={13} /> {new Date(order._createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: '700',
                            background: order.paymentStatus === 'Paid' ? '#e8f5e9' : '#fff3e0',
                            color: order.paymentStatus === 'Paid' ? '#2e7d32' : '#e65100',
                            border: `1px solid ${order.paymentStatus === 'Paid' ? '#c8e6c9' : '#ffe0b2'}`
                          }}
                        >
                          {order.paymentStatus === 'Paid' ? 'Paid Online' : 'COD Pending'}
                        </span>
                        <span style={{ fontWeight: '800', fontSize: '16px', color: 'var(--color-primary)' }}>
                          ₹{order.totalAmount?.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Order Tracking Stepper */}
                    <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid #f0f0f0', background: '#fff' }}>
                      <div style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#888', letterSpacing: '1px', marginBottom: '16px' }}>
                        Shipment Status: <strong style={{ color: 'var(--color-primary)' }}>{order.statusLabel}</strong>
                      </div>

                      {/* Stepper Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', margin: '10px 0 20px' }}>
                        {/* Connecting Line */}
                        <div style={{ position: 'absolute', top: '16px', left: '10%', right: '10%', height: '3px', background: '#e0e0e0', zIndex: 1 }} />
                        <div 
                          style={{ 
                            position: 'absolute', 
                            top: '16px', 
                            left: '10%', 
                            width: `${((order.statusStep - 1) / (STATUS_STEPS.length - 1)) * 80}%`, 
                            height: '3px', 
                            background: 'var(--color-accent)', 
                            zIndex: 2,
                            transition: 'width 0.4s ease'
                          }} 
                        />

                        {STATUS_STEPS.map((s) => {
                          const isDone = s.id <= order.statusStep;
                          const isCurrent = s.id === order.statusStep;
                          const IconComp = s.icon;

                          return (
                            <div key={s.id} style={{ position: 'relative', zIndex: 3, textAlign: 'center', flex: 1 }}>
                              <div
                                style={{
                                  width: '34px',
                                  height: '34px',
                                  borderRadius: '50%',
                                  background: isDone ? 'var(--color-accent)' : '#fff',
                                  border: `2px solid ${isDone ? 'var(--color-accent)' : '#ccc'}`,
                                  color: isDone ? 'var(--color-primary)' : '#999',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  margin: '0 auto 6px',
                                  boxShadow: isCurrent ? '0 0 0 4px rgba(212, 175, 55, 0.25)' : 'none'
                                }}
                              >
                                <IconComp size={16} />
                              </div>
                              <span 
                                className="account-stepper-label"
                                style={{ fontWeight: isDone ? '700' : '500', color: isDone ? 'var(--color-primary)' : '#999' }}
                              >
                                {s.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {order.estimatedDelivery && (
                        <div style={{ fontSize: '13px', color: '#555', background: '#f8f9fa', padding: '10px 14px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Truck size={15} color="var(--color-accent)" /> 
                          Estimated Delivery: <strong>{order.estimatedDelivery}</strong>
                        </div>
                      )}
                    </div>

                    {/* Order Items List */}
                    <div style={{ padding: '20px 24px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
                        Order Items ({order.items?.length || 0})
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {order.items?.map((item, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', paddingBottom: '12px', borderBottom: idx === order.items.length - 1 ? 'none' : '1px solid #f5f5f5' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <img
                                src={item.image || 'https://cdn.shopify.com/s/files/1/0054/6665/2718/files/NightFever-00.jpg?v=1728281818'}
                                alt={item.title}
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = 'https://cdn.shopify.com/s/files/1/0054/6665/2718/files/NightFever-00.jpg?v=1728281818';
                                }}
                                style={{ width: '52px', height: '52px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #eee', background: '#f9f9f9', flexShrink: 0 }}
                              />
                              <div>
                                <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-primary)', margin: 0 }}>
                                  {item.title}
                                </h4>
                                <span style={{ fontSize: '12px', color: '#777' }}>
                                  Qty: {item.quantity} × ₹{item.price?.toLocaleString()}
                                </span>
                              </div>
                            </div>

                            <span style={{ fontWeight: '700', fontSize: '14px', color: 'var(--color-primary)' }}>
                              ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Order Actions Footer */}
                    <div style={{ padding: '16px 24px', background: '#fafafa', borderTop: '1px solid #eee', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          onClick={() => handleReorder(order.items)}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '8px',
                            background: 'var(--color-primary)',
                            color: '#fff',
                            border: 'none',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <RotateCcw size={14} /> Buy Again
                        </button>

                        <button
                          onClick={() => setSelectedInvoice(order)}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '8px',
                            background: '#fff',
                            border: '1px solid #ccc',
                            color: '#444',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <FileText size={14} /> Invoice
                        </button>
                      </div>

                      <a
                        href={`https://wa.me/919876543210?text=${encodeURIComponent(`Hi Ishaya Support, I need help regarding Order #${order.orderId}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          background: '#e8f5e9',
                          color: '#2e7d32',
                          border: '1px solid #c8e6c9',
                          fontSize: '13px',
                          fontWeight: '600',
                          textDecoration: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <MessageSquare size={14} /> Need Help?
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= INVOICE POPUP MODAL ================= */}
        {selectedInvoice && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
            <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '32px', position: 'relative', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
              
              <button
                onClick={() => setSelectedInvoice(null)}
                style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}
              >
                <X size={24} />
              </button>

              {/* Invoice Header */}
              <div style={{ borderBottom: '2px solid var(--color-primary)', paddingBottom: '20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: '800', color: 'var(--color-primary)', margin: 0 }}>
                    ISHAYA LUXURY PERFUMES
                  </h2>
                  <p style={{ fontSize: '12px', color: '#666', margin: '4px 0 0' }}>
                    Tax Invoice / Order Receipt
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--color-primary)' }}>
                    #{selectedInvoice.orderId}
                  </span>
                  <div style={{ fontSize: '12px', color: '#777', marginTop: '2px' }}>
                    Date: {new Date(selectedInvoice._createdAt).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px', fontSize: '13px', background: '#fafafa', padding: '16px', borderRadius: '10px' }}>
                <div>
                  <strong style={{ color: 'var(--color-primary)' }}>Billed To:</strong>
                  <div>{selectedInvoice.customerName || 'Customer'}</div>
                  <div>Phone: +91 {selectedInvoice.phone}</div>
                  <div>Email: {selectedInvoice.email || 'N/A'}</div>
                </div>
                <div>
                  <strong style={{ color: 'var(--color-primary)' }}>Shipping Address:</strong>
                  <div>{selectedInvoice.shippingAddress?.address || 'Street Address'}</div>
                  <div>{selectedInvoice.shippingAddress?.city || 'City'}, {selectedInvoice.shippingAddress?.postalCode || 'Pincode'}</div>
                  <div>Payment: <strong>{selectedInvoice.paymentMethod === 'online' ? 'Razorpay Online' : 'Cash on Delivery'}</strong></div>
                </div>
              </div>

              {/* Items Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#f0f0f0', textTransform: 'uppercase', fontSize: '11px', color: '#555', textAlign: 'left' }}>
                    <th style={{ padding: '10px' }}>Item Description</th>
                    <th style={{ padding: '10px', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '10px', textAlign: 'right' }}>Price</th>
                    <th style={{ padding: '10px', textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedInvoice.items?.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '10px', fontWeight: '600' }}>{item.title}</td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>{item.quantity}</td>
                      <td style={{ padding: '10px', textAlign: 'right' }}>₹{item.price?.toLocaleString()}</td>
                      <td style={{ padding: '10px', textAlign: 'right', fontWeight: '700' }}>₹{((item.price || 0) * (item.quantity || 1)).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Total Summary */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
                <div style={{ width: '220px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#666' }}>
                    <span>Subtotal:</span>
                    <span>₹{selectedInvoice.totalAmount?.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#666' }}>
                    <span>Shipping:</span>
                    <span style={{ color: '#2e7d32', fontWeight: '600' }}>FREE</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '2px solid var(--color-primary)', fontWeight: '800', fontSize: '16px', color: 'var(--color-primary)' }}>
                    <span>Total Amount:</span>
                    <span>₹{selectedInvoice.totalAmount?.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #eee', paddingTop: '16px' }}>
                <span style={{ fontSize: '12px', color: '#888' }}>
                  Thank you for shopping with Ishaya Luxury Perfumes.
                </span>
                <button
                  onClick={() => window.print()}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    background: 'var(--color-primary)',
                    color: '#fff',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Printer size={15} /> Print Invoice
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
