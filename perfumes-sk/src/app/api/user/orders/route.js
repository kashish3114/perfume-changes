import { NextResponse } from 'next/server';
import { createClient } from '@sanity/client';

// Mock sample orders for demo/testing when database query returns empty
const MOCK_DEMO_ORDERS = [
  {
    _id: 'demo-order-1',
    orderId: 'RP-ISH8921',
    customerName: 'Customer',
    email: 'customer@example.com',
    phone: '9876543210',
    shippingAddress: {
      address: 'Suite 402, Luxury Towers, MG Road',
      city: 'Mumbai',
      postalCode: '400001',
    },
    items: [
      {
        productId: '7185138745390',
        title: 'Velvet Oud Eau De Parfum',
        quantity: 1,
        price: 1899,
        image: 'https://cdn.shopify.com/s/files/1/0054/6665/2718/files/NightFever-00.jpg?v=1728281818',
      },
      {
        productId: '7592224456750',
        title: 'Rose Noir Luxury Spray',
        quantity: 1,
        price: 1499,
        image: 'https://cdn.shopify.com/s/files/1/0054/6665/2718/files/NightFever-02.jpg?v=1728281818',
      }
    ],
    totalAmount: 3398,
    paymentMethod: 'online',
    paymentStatus: 'Paid',
    razorpayOrderId: 'order_Nx8912389',
    razorpayPaymentId: 'pay_Nx8912390',
    _createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    statusStep: 3, // 1: Placed, 2: Confirmed, 3: Shipped, 4: Out for Delivery, 5: Delivered
    statusLabel: 'Shipped',
    trackingNumber: 'AWB-ISH8921-X',
    courierName: 'Blue Dart Express',
    estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
  },
  {
    _id: 'demo-order-2',
    orderId: 'RP-ISH7412',
    customerName: 'Customer',
    email: 'customer@example.com',
    phone: '9876543210',
    shippingAddress: {
      address: 'Suite 402, Luxury Towers, MG Road',
      city: 'Mumbai',
      postalCode: '400001',
    },
    items: [
      {
        productId: '3',
        title: 'Citrus Aura Fresh Cologne',
        quantity: 1,
        price: 1299,
        image: 'https://cdn.shopify.com/s/files/1/0054/6665/2718/files/NightFever-03.jpg?v=1728281818',
      }
    ],
    totalAmount: 1299,
    paymentMethod: 'online',
    paymentStatus: 'Paid',
    razorpayOrderId: 'order_Nx7412001',
    razorpayPaymentId: 'pay_Nx7412002',
    _createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    statusStep: 5,
    statusLabel: 'Delivered',
    trackingNumber: 'AWB-ISH7412-X',
    courierName: 'Delhivery',
    estimatedDelivery: 'Delivered on ' + new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
  }
];

export async function POST(req) {
  try {
    const { phone } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Clean phone number to extract digits
    const cleanDigits = phone.replace(/\D/g, '');
    const last10Digits = cleanDigits.slice(-10);

    let orders = [];

    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '92sib1op';
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
    const token = process.env.SANITY_API_TOKEN;

    if (projectId && projectId !== 'mock_project_id') {
      try {
        const sanityClient = createClient({
          projectId,
          dataset,
          apiVersion: '2024-01-01',
          token,
          useCdn: false,
        });

        // Query Sanity orders matching phone number containing last 10 digits
        const query = `*[_type == "order" && (phone match $cleanPhone || phone match $last10)] | order(_createdAt desc)`;
        orders = await sanityClient.fetch(query, {
          cleanPhone: `*${cleanDigits}*`,
          last10: `*${last10Digits}*`,
        });
      } catch (err) {
        console.warn('Error fetching orders from Sanity:', err.message);
      }
    }

    // Process orders to ensure status steps & tracking labels are assigned
    if (orders && orders.length > 0) {
      orders = orders.map((o) => {
        let step = 2; // Default confirmed
        let label = 'Processing';
        if (o.paymentStatus === 'Paid') {
          step = 3;
          label = 'Shipped';
        }
        return {
          ...o,
          statusStep: o.statusStep || step,
          statusLabel: o.statusLabel || label,
          trackingNumber: o.trackingNumber || `AWB-${(o.orderId || 'ISH').replace(/[^a-zA-Z0-9]/g, '')}`,
          courierName: o.courierName || 'Express Courier',
          estimatedDelivery: o.estimatedDelivery || '3-5 Business Days',
        };
      });
    } else {
      orders = [];
    }

    return NextResponse.json({
      success: true,
      orders,
      count: orders.length,
    });
  } catch (error) {
    console.error('API /api/user/orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch user orders' }, { status: 500 });
  }
}
