# Meta Ads Setup Guide (Catalog & Pixel Events)

This guide explains how to connect your newly implemented Facebook Pixel events and dynamic product catalog to your Meta Business Manager.

## 1. Connecting Your Product Catalog

We have created an automated, dynamic product catalog feed that pulls your perfumes straight from Sanity. You will connect this to Meta Commerce Manager so that your Facebook and Instagram shops automatically update with new products, prices, and stock statuses.

### Step-by-Step Instructions:
1. Go to [Meta Commerce Manager](https://business.facebook.com/commerce/) and log in with your Facebook Business account.
2. Click **Add Catalog**.
3. Select **E-commerce** as the catalog type and click **Next**.
4. Select **Upload Product Info** as your configuration method.
5. Name your catalog (e.g., "Ishaya Luxury Catalog") and click **Create**.
6. Once created, click on **View Catalog**.
7. In the left-hand menu, navigate to **Catalog > Data Sources**.
8. Choose **Data Feed** and click **Next**.
9. Select **Scheduled Feed** (this ensures Meta automatically fetches updates from your website).
10. **Enter Your Feed URL**: Paste your live production feed URL. 
    - E.g., `https://ishayaluxury.com/api/feed` (replace with your actual live domain).
    - *Note: Leave the username and password fields blank, as our feed route is public.*
11. **Set the Schedule**: Choose a schedule for Meta to fetch your feed (Daily is recommended).
12. Click **Save and Upload**.

Meta will now read your catalog and generate your items. Any changes made in Sanity will sync automatically to Meta.

---

## 2. Setting Up Pixel Events

We have already configured the Meta Pixel in your codebase. It automatically tracks the following standard e-commerce events and one custom global event.

### What is currently tracked:
- **PageView**: Fires on every page load.
- **ViewContent**: Fires when a customer views a specific product detail page. Passes the product ID and price.
- **AddToCart**: Fires when a customer adds a product to their bag. Passes the product ID and price.
- **InitiateCheckout**: Fires when the customer loads the checkout page. Passes all cart items and total value.
- **Purchase**: Fires when a checkout is successfully completed (via Razorpay or COD). Passes purchased items and revenue.
- **ButtonClick (Custom)**: Fires on every single button or link click across your website, capturing the button text and URL.

### How to verify your events:
1. Go to [Meta Events Manager](https://business.facebook.com/events_manager2/).
2. Select your **Data Source** (your Meta Pixel).
3. Go to the **Test Events** tab.
4. Enter your live website URL and click **Open Website**.
5. Browse your website as a customer would (click buttons, view a perfume, add to cart, and checkout).
6. Switch back to the Events Manager tab to see the events populate in real-time. Make sure that the `content_ids` (Product IDs) coming from your `ViewContent`, `AddToCart`, and `Purchase` events match the IDs in your newly connected Product Catalog.

### Connecting your Catalog to your Pixel:
For Dynamic Ads to work, Meta needs to know that the products people view on your website match the products in your catalog.
1. In Commerce Manager, open your Catalog.
2. Go to **Events** in the left-hand menu.
3. Click **Connect to Tracking** and select your Meta Pixel.
4. Click **Save**.

Your setup is complete! You can now run highly optimized Dynamic Product Ads (DPA) targeting people who viewed or added specific perfumes to their cart but did not purchase.
