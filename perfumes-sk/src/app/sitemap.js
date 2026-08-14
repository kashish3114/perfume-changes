import { getPerfumes } from '@/lib/sanity';

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ishaya.in';

  // Core static routes
  const routes = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/account`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  // Fetch dynamic product routes
  try {
    const products = await getPerfumes();
    if (products && Array.isArray(products)) {
      const productRoutes = products
        .filter((p) => p && p.slug)
        .map((product) => ({
          url: `${baseUrl}/product/${product.slug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.8,
        }));
      return [...routes, ...productRoutes];
    }
  } catch (error) {
    console.error('Error generating sitemap product routes:', error);
  }

  return routes;
}
