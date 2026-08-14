'use client'

import React, { useState, useEffect, useRef } from 'react';
import { useCart } from '../../lib/CartContext';
import { 
  ShoppingBag, 
  ArrowLeft, 
  CheckCircle, 
  Gift, 
  CreditCard, 
  Truck, 
  User, 
  MapPin, 
  ChevronRight, 
  ShieldCheck,
  Edit2
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { trackGABeginCheckout, trackGAPurchase } from '../../lib/analytics';

const loadScript = (src) => {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cartItems,
    cartSubtotal,
    cartTotal,
    cartSavings,
    clearCart
  } = useCart();

  const [checkoutStep, setCheckoutStep] = useState(1); // Step 1: Contact, Step 2: Address, Step 3: Payment

  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    postalCode: ''
  });

  const [stepErrors, setStepErrors] = useState({});
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [isProcessing, setIsProcessing] = useState(false);

  const hasTrackedCheckoutRef = useRef(false);

  useEffect(() => {
    if (!hasTrackedCheckoutRef.current && cartItems.length > 0) {
      if (typeof window !== 'undefined' && window.fbq) {
        window.fbq('track', 'InitiateCheckout', {
          content_ids: cartItems.map(item => item.id || item._id),
          content_type: 'product',
          currency: 'INR',
          value: cartTotal,
          num_items: cartItems.length
        });
      }
      trackGABeginCheckout(cartItems, cartTotal);
      hasTrackedCheckoutRef.current = true;
    }
  }, [cartItems, cartTotal]);

  // Redirect to home if cart is empty and success modal is not open
  useEffect(() => {
    if (cartItems.length === 0 && !isSuccessOpen) {
      const timer = setTimeout(() => {
        if (cartItems.length === 0 && !isSuccessOpen) {
          router.push('/');
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [cartItems, isSuccessOpen, router]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (stepErrors[name]) {
      setStepErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Step 1 Validation
  const validateStep1 = () => {
    const errors = {};
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email address.';
    }
    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Please enter a valid 10-digit mobile number.';
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Step 2 Validation
  const validateStep2 = () => {
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'First name is required.';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required.';
    if (!formData.address.trim()) errors.address = 'Street address is required.';
    if (!formData.city.trim()) errors.city = 'City is required.';
    if (!formData.postalCode.trim()) errors.postalCode = 'Postal code is required.';

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextToStep2 = (e) => {
    e.preventDefault();
    if (validateStep1()) {
      setCheckoutStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextToStep3 = (e) => {
    e.preventDefault();
    if (validateStep2()) {
      setCheckoutStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();

    if (!validateStep1() || !validateStep2()) {
      alert('Please fill in all required fields accurately.');
      return;
    }

    // --- Cash On Delivery ---
    if (paymentMethod === 'cod') {
      const generatedId = 'RP-ISH' + Math.floor(100000 + Math.random() * 900000);
      setOrderId(generatedId);
      
      if (typeof window !== 'undefined' && window.fbq) {
        window.fbq('track', 'Purchase', {
          content_ids: cartItems.map(item => item.id || item._id),
          content_type: 'product',
          currency: 'INR',
          value: cartTotal,
          num_items: cartItems.length
        });
      }
      
      clearCart();
      setIsSuccessOpen(true);
      return;
    }

    // --- Online Payment via Razorpay (UPI / Cards / Netbanking) ---
    setIsProcessing(true);
    try {
      const scriptLoaded = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
      if (!scriptLoaded) {
        alert('Razorpay SDK failed to load. Please check your internet connection.');
        setIsProcessing(false);
        return;
      }

      const orderResponse = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: cartTotal }),
      });

      if (!orderResponse.ok) {
        throw new Error('Failed to create Razorpay order on server.');
      }
      const order = await orderResponse.json();

      if (order.error) {
        alert('Server error: ' + order.error);
        setIsProcessing(false);
        return;
      }

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'Ishaya Luxury Perfumes',
        description: 'Premium Olfactory Order Placement',
        image: '/logo.png',
        order_id: order.id,
        handler: async function (response) {
          try {
            const verifyResponse = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                customer: formData,
                items: cartItems,
                totalAmount: cartTotal,
                paymentMethod: paymentMethod,
              }),
            });

            const verifyData = await verifyResponse.json();

            if (verifyData.status === 'success') {
              const generatedId = 'RP-' + order.id.slice(-6).toUpperCase();
              setOrderId(generatedId);
              
              if (typeof window !== 'undefined' && window.fbq) {
                window.fbq('track', 'Purchase', {
                  content_ids: cartItems.map(item => item.id || item._id),
                  content_type: 'product',
                  currency: 'INR',
                  value: cartTotal,
                  num_items: cartItems.length
                });
              }

              // Google Analytics 4 tracking
              trackGAPurchase(generatedId, cartTotal, cartItems);
              
              clearCart();
              setIsSuccessOpen(true);
            } else {
              alert('Payment verification failed. Please contact support.');
            }
          } catch (err) {
            console.error('Verification error:', err);
            alert('Payment verification error. Please contact support.');
          }
        },
        prefill: {
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          contact: formData.phone,
        },
        theme: {
          color: '#d4af37',
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
          },
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

    } catch (error) {
      console.error('Payment initialization error:', error);
      alert('Payment initialization failed: ' + error.message);
      setIsProcessing(false);
    }
  };

  const handleCloseSuccess = () => {
    setIsSuccessOpen(false);
    router.push('/');
  };

  const STEP_TITLES = [
    { step: 1, title: 'Contact Info', icon: User },
    { step: 2, title: 'Shipping Address', icon: MapPin },
    { step: 3, title: 'Payment & Review', icon: CreditCard },
  ];

  return (
    <div className="container section-padding checkout-main-container">
      <div style={{ marginBottom: '24px' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '500', color: 'var(--color-accent)', textDecoration: 'none' }}>
          <ArrowLeft size={16} />
          <span>Back to Fragrances</span>
        </Link>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '32px', fontWeight: '700', color: 'var(--color-primary)', margin: '0 0 6px' }}>
          Secured Checkout
        </h1>
        <p style={{ color: '#666', fontSize: '15px', margin: 0 }}>
          Complete your 3-step luxury olfactory order delivery.
        </p>
      </div>

      {/* ================= 3-STEP PROGRESS STEPPER ================= */}
      <div className="checkout-stepper-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
          {/* Connecting background bar */}
          <div style={{ position: 'absolute', top: '18px', left: '15%', right: '15%', height: '3px', background: '#e5e7eb', zIndex: 1 }} />
          <div 
            style={{ 
              position: 'absolute', 
              top: '18px', 
              left: '15%', 
              width: checkoutStep === 1 ? '0%' : checkoutStep === 2 ? '35%' : '70%', 
              height: '3px', 
              background: 'var(--color-accent)', 
              zIndex: 2,
              transition: 'width 0.4s ease'
            }} 
          />

          {STEP_TITLES.map((st) => {
            const isDone = st.step < checkoutStep;
            const isCurrent = st.step === checkoutStep;
            const IconComp = st.icon;

            return (
              <div 
                key={st.step} 
                onClick={() => isDone && setCheckoutStep(st.step)}
                style={{ 
                  position: 'relative', 
                  zIndex: 3, 
                  textAlign: 'center', 
                  flex: 1, 
                  cursor: isDone ? 'pointer' : 'default' 
                }}
              >
                <div
                  className="checkout-step-circle"
                  style={{
                    background: isDone || isCurrent ? 'var(--color-primary)' : '#fff',
                    border: `2px solid ${isDone || isCurrent ? 'var(--color-accent)' : '#d1d5db'}`,
                    color: isDone || isCurrent ? 'var(--color-accent)' : '#9ca3af',
                    boxShadow: isCurrent ? '0 0 0 4px rgba(212, 175, 55, 0.2)' : 'none',
                  }}
                >
                  {isDone ? <CheckCircle size={18} color="var(--color-accent)" /> : <IconComp size={18} />}
                </div>
                <span className="checkout-step-label" style={{ fontWeight: isCurrent ? '700' : '600', color: isCurrent ? 'var(--color-primary)' : '#6b7280' }}>
                  {st.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="checkout-grid">
        
        {/* ================= WIZARD FORM (LEFT) ================= */}
        <div>
          {/* STEP 1: CONTACT INFORMATION */}
          {checkoutStep === 1 && (
            <form onSubmit={handleNextToStep2} className="checkout-card-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #f0f0f0' }}>
                <User size={20} color="var(--color-accent)" />
                <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: 'var(--color-primary)' }}>Step 1: Contact Information</h2>
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  className="form-input"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.email ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                />
                {stepErrors.email && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.email}</span>}
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>
                  Mobile Number (For Delivery Updates)
                </label>
                <input
                  type="tel"
                  name="phone"
                  className="form-input"
                  placeholder="Enter 10-digit mobile number"
                  value={formData.phone}
                  onChange={handleInputChange}
                  maxLength={10}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.phone ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                />
                {stepErrors.phone && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.phone}</span>}
              </div>

              <button 
                type="submit" 
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--color-primary)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '600',
                  fontSize: '15px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <span>Continue to Shipping Address</span>
                <ChevronRight size={18} />
              </button>
            </form>
          )}

          {/* STEP 2: SHIPPING ADDRESS */}
          {checkoutStep === 2 && (
            <form onSubmit={handleNextToStep3} className="checkout-card-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <MapPin size={20} color="var(--color-accent)" />
                  <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: 'var(--color-primary)' }}>Step 2: Shipping Address</h2>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutStep(1)}
                  style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontSize: '13px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Edit2 size={13} /> Edit Contact
                </button>
              </div>

              {/* Saved Contact Badge Summary */}
              <div style={{ padding: '10px 14px', background: '#f8f9fa', borderRadius: '8px', marginBottom: '20px', fontSize: '13px', color: '#555', border: '1px solid #eee' }}>
                Contact: <strong>{formData.email}</strong> • <strong>+91 {formData.phone}</strong>
              </div>

              <div className="checkout-form-grid" style={{ marginBottom: '16px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    className="form-input"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.firstName ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                  />
                  {stepErrors.firstName && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.firstName}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    className="form-input"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.lastName ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                  />
                  {stepErrors.lastName && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.lastName}</span>}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>Delivery Street Address</label>
                <input
                  type="text"
                  name="address"
                  className="form-input"
                  placeholder="Apartment, suite, unit, house number, etc."
                  value={formData.address}
                  onChange={handleInputChange}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.address ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                />
                {stepErrors.address && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.address}</span>}
              </div>

              <div className="checkout-form-grid" style={{ marginBottom: '24px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>City</label>
                  <input
                    type="text"
                    name="city"
                    className="form-input"
                    value={formData.city}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.city ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                  />
                  {stepErrors.city && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.city}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', display: 'block' }}>Postal Pincode</label>
                  <input
                    type="text"
                    name="postalCode"
                    className="form-input"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: stepErrors.postalCode ? '1px solid #e53e3e' : '1px solid #ddd', fontSize: '15px' }}
                  />
                  {stepErrors.postalCode && <span style={{ color: '#e53e3e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{stepErrors.postalCode}</span>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setCheckoutStep(1)}
                  style={{
                    padding: '14px 20px',
                    borderRadius: '10px',
                    border: '1px solid #ddd',
                    background: '#fff',
                    color: '#555',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Back
                </button>
                <button 
                  type="submit" 
                  style={{
                    flex: 1,
                    padding: '14px',
                    background: 'var(--color-primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: '600',
                    fontSize: '15px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <span>Continue to Payment & Review</span>
                  <ChevronRight size={18} />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: PAYMENT & FINAL REVIEW */}
          {checkoutStep === 3 && (
            <form onSubmit={handleFinalSubmit} className="checkout-card-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <CreditCard size={20} color="var(--color-accent)" />
                  <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: 'var(--color-primary)' }}>Step 3: Payment & Place Order</h2>
                </div>
              </div>

              {/* Review Info Card */}
              <div style={{ background: '#fafafa', borderRadius: '12px', padding: '16px', marginBottom: '24px', border: '1px solid #eeeeee', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ color: '#888', textTransform: 'uppercase', fontSize: '11px', fontWeight: '700', display: 'block' }}>Contact</span>
                    <strong style={{ color: 'var(--color-primary)' }}>{formData.email}</strong> • +91 {formData.phone}
                  </div>
                  <button type="button" onClick={() => setCheckoutStep(1)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: '600', cursor: 'pointer', fontSize: '12px' }}>Edit</button>
                </div>
                <div style={{ height: '1px', background: '#eee' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ color: '#888', textTransform: 'uppercase', fontSize: '11px', fontWeight: '700', display: 'block' }}>Ship To</span>
                    <strong style={{ color: 'var(--color-primary)' }}>{formData.firstName} {formData.lastName}</strong>, {formData.address}, {formData.city} - {formData.postalCode}
                  </div>
                  <button type="button" onClick={() => setCheckoutStep(2)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: '600', cursor: 'pointer', fontSize: '12px' }}>Edit</button>
                </div>
              </div>

              {/* Payment Methods */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontWeight: '700', fontSize: '14px', marginBottom: '12px', color: 'var(--color-primary)' }}>
                  Select Payment Method
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', border: paymentMethod === 'online' ? '2px solid var(--color-accent)' : '1px solid #e2e8f0', borderRadius: '10px', cursor: 'pointer', background: paymentMethod === 'online' ? '#fffdf5' : '#fff' }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online"
                      checked={paymentMethod === 'online'}
                      onChange={() => setPaymentMethod('online')}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--color-accent)' }}
                    />
                    <CreditCard size={22} color={paymentMethod === 'online' ? 'var(--color-accent)' : '#718096'} />
                    <div style={{ flex: 1 }}>
                      <span style={{ display: 'block', fontWeight: '700', color: 'var(--color-primary)', fontSize: '14px' }}>UPI, Cards &amp; Netbanking</span>
                      <span style={{ fontSize: '12px', color: '#718096' }}>Pay securely via Razorpay (GPay, PhonePe, Cards)</span>
                    </div>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', border: paymentMethod === 'cod' ? '2px solid var(--color-accent)' : '1px solid #e2e8f0', borderRadius: '10px', cursor: 'pointer', background: paymentMethod === 'cod' ? '#fffdf5' : '#fff' }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--color-accent)' }}
                    />
                    <Truck size={22} color={paymentMethod === 'cod' ? 'var(--color-accent)' : '#718096'} />
                    <div style={{ flex: 1 }}>
                      <span style={{ display: 'block', fontWeight: '700', color: 'var(--color-primary)', fontSize: '14px' }}>Cash On Delivery (COD)</span>
                      <span style={{ fontSize: '12px', color: '#718096' }}>Pay cash at your doorstep when delivered</span>
                    </div>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setCheckoutStep(2)}
                  style={{
                    padding: '14px 20px',
                    borderRadius: '10px',
                    border: '1px solid #ddd',
                    background: '#fff',
                    color: '#555',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  style={{
                    flex: 1,
                    padding: '14px',
                    background: 'var(--color-primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: '700',
                    fontSize: '15px',
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <ShieldCheck size={18} color="var(--color-accent)" />
                  <span>{isProcessing ? 'Processing Order...' : (paymentMethod === 'online' ? `Pay ₹${cartTotal} Securely` : 'Place Cash On Delivery Order')}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* ================= ORDER SUMMARY SIDEBAR (RIGHT) ================= */}
        <div className="checkout-card-box" style={{ height: 'fit-content' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-primary)', marginBottom: '16px', borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
            Bag Summary ({cartItems.length})
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px', maxHeight: '280px', overflowY: 'auto' }}>
            {cartItems.map((item) => (
              <div key={item.id} style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #eee', background: '#fafafa' }}
                  />
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-primary)', margin: 0 }}>{item.title}</p>
                    <p style={{ fontSize: '11px', color: '#777', margin: 0 }}>Qty: {item.quantity}</p>
                  </div>
                </div>
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--color-primary)' }}>₹{(item.salePrice || item.price) * item.quantity}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #eee', paddingTop: '16px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#666' }}>
              <span>Subtotal</span>
              <span style={{ textDecoration: 'line-through' }}>₹{cartSubtotal}</span>
            </div>
            {cartSavings > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2e7d32', fontWeight: '600' }}>
                <span>Discount Saved</span>
                <span>- ₹{cartSavings}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#666' }}>
              <span>Express Insured Delivery</span>
              <span style={{ color: '#2e7d32', fontWeight: '700' }}>FREE</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid var(--color-primary)', paddingTop: '12px', fontWeight: '800', fontSize: '16px', color: 'var(--color-primary)' }}>
              <span>Total Payable</span>
              <span>₹{cartTotal}</span>
            </div>
          </div>

          <div style={{ marginTop: '20px', padding: '12px', backgroundColor: '#fafafa', borderRadius: '8px', border: '1px solid #eee', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <Gift size={18} color="var(--color-accent)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '12px', color: '#555', lineHeight: '1.4' }}>
              Includes signature champagne gold gift packaging.
            </span>
          </div>
        </div>

      </div>

      {/* ================= SUCCESS MODAL OVERLAY ================= */}
      {isSuccessOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '32px', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ width: '64px', height: '64px', background: '#e8f5e9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2e7d32', margin: '0 auto 16px' }}>
              <CheckCircle size={36} />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--color-primary)', margin: '0 0 8px' }}>Order Confirmed!</h2>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
              Your luxury order has been placed. A confirmation email has been dispatched to <strong>{formData.email}</strong>.
            </p>
            <div style={{ backgroundColor: '#fafafa', borderRadius: '10px', padding: '16px', marginBottom: '24px', textAlign: 'left', fontSize: '13px', border: '1px solid #eee' }}>
              <p style={{ margin: '0 0 6px' }}><strong>Order Ref:</strong> {orderId}</p>
              <p style={{ margin: '0 0 6px' }}><strong>Recipient:</strong> {formData.firstName} {formData.lastName}</p>
              <p style={{ margin: '0 0 6px' }}><strong>Estimated Delivery:</strong> 3 - 5 Business Days</p>
              <p style={{ margin: 0 }}><strong>Payment:</strong> {paymentMethod === 'online' ? 'Paid Online' : 'Cash On Delivery'}</p>
            </div>
            <button onClick={handleCloseSuccess} style={{ width: '100%', padding: '14px', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: '700', fontSize: '15px', cursor: 'pointer' }}>
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
