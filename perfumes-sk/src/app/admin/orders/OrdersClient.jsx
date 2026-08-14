'use client';

import { useState, useEffect } from 'react';

export default function OrdersClient({ initialOrders }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Protect the page with the studio password
  const handleLogin = (e) => {
    e.preventDefault();
    if (password === process.env.NEXT_PUBLIC_STUDIO_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError('Incorrect password');
    }
  };

  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = initialOrders.filter((order) => {
    // 1. Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = order.orderId?.toLowerCase().includes(q);
      const matchName = order.customerName?.toLowerCase().includes(q);
      const matchPhone = order.phone?.toLowerCase().includes(q);
      const matchEmail = order.email?.toLowerCase().includes(q);
      if (!matchId && !matchName && !matchPhone && !matchEmail) return false;
    }

    // 2. Status Filter
    if (statusFilter !== 'all') {
      if (order.paymentStatus !== statusFilter) return false;
    }

    // 3. Payment Method Filter
    if (methodFilter !== 'all') {
      if (order.paymentMethod !== methodFilter) return false;
    }

    // 4. Date Range Filter
    const orderDate = new Date(order._createdAt);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (datePreset === 'today') {
      const start = new Date(today);
      const end = new Date(today);
      end.setDate(end.getDate() + 1);
      if (orderDate < start || orderDate >= end) return false;
    } else if (datePreset === 'yesterday') {
      const start = new Date(today);
      start.setDate(start.getDate() - 1);
      const end = new Date(today);
      if (orderDate < start || orderDate >= end) return false;
    } else if (datePreset === 'week') {
      const start = new Date(today);
      start.setDate(start.getDate() - 7);
      if (orderDate < start) return false;
    } else if (datePreset === 'month') {
      const start = new Date(today);
      start.setDate(start.getDate() - 30);
      if (orderDate < start) return false;
    } else if (datePreset === 'custom') {
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (orderDate < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (orderDate > end) return false;
      }
    }

    return true;
  });

  const exportToCSV = () => {
    if (!filteredOrders || filteredOrders.length === 0) return;

    // Define CSV headers (exporting Customer Address instead of Customer Name)
    const headers = ['Order ID', 'Date', 'Customer Address', 'Email', 'Phone', 'Total Amount', 'Payment Method', 'Status'];
    
    // Map data to rows
    const rows = filteredOrders.map(order => {
      const addr = order.shippingAddress;
      const addressStr = addr 
        ? `${addr.address || ''}, ${addr.city || ''} - ${addr.postalCode || ''}`
        : '';
      return [
        order.orderId,
        new Date(order._createdAt).toLocaleDateString(),
        addressStr,
        order.email,
        order.phone,
        order.totalAmount,
        order.paymentMethod,
        order.paymentStatus
      ];
    });

    // Construct CSV string
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Create a Blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `orders_export_${new Date().toLocaleDateString()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isAuthenticated) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f9f9f9' }}>
        <form onSubmit={handleLogin} style={{ padding: '40px', background: 'white', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', textAlign: 'center' }}>
          <h2 style={{ marginBottom: '20px', color: '#333' }}>Admin Login</h2>
          <input 
            type="password" 
            placeholder="Enter Admin Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: '10px', width: '100%', marginBottom: '15px', border: '1px solid #ccc', borderRadius: '4px' }}
          />
          {error && <p style={{ color: 'red', fontSize: '14px', marginBottom: '15px' }}>{error}</p>}
          <button type="submit" style={{ padding: '10px 20px', background: '#000', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', width: '100%' }}>
            Access Dashboard
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', color: '#111', margin: 0 }}>Orders Dashboard</h1>
        <button 
          onClick={exportToCSV}
          style={{ padding: '10px 20px', background: '#bfa15f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          ⬇️ Export to CSV (Excel)
        </button>
      </div>

      {/* Filters Control Panel */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: '24px', display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'flex-end' }}>
        {/* Search */}
        <div style={{ flex: '1 1 200px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>Search Orders</label>
          <input 
            type="text" 
            placeholder="ID, name, phone, email..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' }}
          />
        </div>

        {/* Date Preset */}
        <div style={{ width: '150px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>Date Range</label>
          <select 
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' }}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        {/* Custom Date Range Inputs */}
        {datePreset === 'custom' && (
          <>
            <div style={{ width: '130px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>Start Date</label>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ width: '100%', padding: '7px 8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' }}
              />
            </div>
            <div style={{ width: '130px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>End Date</label>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{ width: '100%', padding: '7px 8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' }}
              />
            </div>
          </>
        )}

        {/* Payment Status */}
        <div style={{ width: '130px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>Payment Status</label>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' }}
          >
            <option value="all">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        {/* Payment Method */}
        <div style={{ width: '130px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>Payment Method</label>
          <select 
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' }}
          >
            <option value="all">All Methods</option>
            <option value="online">Online</option>
            <option value="upi">UPI</option>
            <option value="cod">COD</option>
          </select>
        </div>
      </div>

      <div style={{ overflowX: 'auto', background: 'white', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f4f4f4', borderBottom: '2px solid #ddd' }}>
              <th style={{ padding: '15px', color: '#555' }}>Order ID</th>
              <th style={{ padding: '15px', color: '#555' }}>Date</th>
              <th style={{ padding: '15px', color: '#555' }}>Customer Name</th>
              <th style={{ padding: '15px', color: '#555' }}>Address</th>
              <th style={{ padding: '15px', color: '#555' }}>Email</th>
              <th style={{ padding: '15px', color: '#555' }}>Phone</th>
              <th style={{ padding: '15px', color: '#555' }}>Amount</th>
              <th style={{ padding: '15px', color: '#555' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ padding: '30px', textAlign: 'center', color: '#888' }}>
                  No orders found matching filters.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const addr = order.shippingAddress;
                const addressStr = addr 
                  ? `${addr.address || ''}, ${addr.city || ''} - ${addr.postalCode || ''}`
                  : '-';
                return (
                  <tr key={order._id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '15px', fontWeight: 'bold' }}>{order.orderId || '-'}</td>
                    <td style={{ padding: '15px' }}>{new Date(order._createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: '15px' }}>{order.customerName}</td>
                    <td style={{ padding: '15px', fontSize: '13px', color: '#555', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={addressStr}>
                      {addressStr}
                    </td>
                    <td style={{ padding: '15px' }}>{order.email}</td>
                    <td style={{ padding: '15px' }}>{order.phone}</td>
                    <td style={{ padding: '15px' }}>₹{order.totalAmount}</td>
                    <td style={{ padding: '15px' }}>
                      <span style={{ 
                        padding: '4px 10px', 
                        background: order.paymentStatus === 'Paid' ? '#e6f4ea' : '#fef0f0', 
                        color: order.paymentStatus === 'Paid' ? '#1e8e3e' : '#d93025',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: 'bold'
                      }}>
                        {order.paymentStatus || 'Pending'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
