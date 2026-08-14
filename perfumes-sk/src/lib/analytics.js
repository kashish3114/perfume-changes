'use client';

/**
 * Utility functions for Google Analytics 4 (GA4) e-commerce event tracking.
 */

// Helper to push GA4 events to dataLayer / window.gtag safely
export const sendGAEvent = (eventName, params = {}) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, params);
  }
};

/**
 * Track when a user views a product details page (view_item)
 */
export const trackGAViewItem = (product) => {
  if (!product) return;
  
  const price = Number(product.salePrice || product.price || 0);
  const productId = String(product.id || product._id || product.slug || '');

  sendGAEvent('view_item', {
    currency: 'INR',
    value: price,
    items: [
      {
        item_id: productId,
        item_name: product.title || product.name || 'Perfume',
        item_category: product.category || 'Perfume',
        price: price,
        quantity: 1,
      },
    ],
  });
};

/**
 * Track when a product is added to cart (add_to_cart)
 */
export const trackGAAddToCart = (product, quantity = 1) => {
  if (!product) return;

  const price = Number(product.salePrice || product.price || 0);
  const productId = String(product.id || product._id || product.slug || '');

  sendGAEvent('add_to_cart', {
    currency: 'INR',
    value: price * quantity,
    items: [
      {
        item_id: productId,
        item_name: product.title || product.name || 'Perfume',
        item_category: product.category || 'Perfume',
        price: price,
        quantity: quantity,
      },
    ],
  });
};

/**
 * Track when checkout is initiated (begin_checkout)
 */
export const trackGABeginCheckout = (cartItems = [], totalValue = 0) => {
  if (!cartItems || cartItems.length === 0) return;

  const items = cartItems.map((item) => ({
    item_id: String(item.id || item._id || ''),
    item_name: item.title || item.name || 'Perfume',
    item_category: item.category || 'Perfume',
    price: Number(item.salePrice || item.price || 0),
    quantity: item.quantity || 1,
  }));

  sendGAEvent('begin_checkout', {
    currency: 'INR',
    value: Number(totalValue || 0),
    items: items,
  });
};

/**
 * Track successful order completion (purchase)
 */
export const trackGAPurchase = (orderId, totalValue = 0, cartItems = []) => {
  if (!orderId) return;

  const items = cartItems.map((item) => ({
    item_id: String(item.id || item._id || ''),
    item_name: item.title || item.name || 'Perfume',
    item_category: item.category || 'Perfume',
    price: Number(item.salePrice || item.price || 0),
    quantity: item.quantity || 1,
  }));

  sendGAEvent('purchase', {
    transaction_id: String(orderId),
    value: Number(totalValue || 0),
    currency: 'INR',
    items: items,
  });
};
