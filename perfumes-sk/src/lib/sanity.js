import { createClient } from '@sanity/client';

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '92sib1op';
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
const apiVersion = '2024-01-01';

const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
});

export function getSanityClient() {
  return client;
}

const PRODUCT_FIELDS = `
  "id": _id,
  title,
  "slug": slug.current,
  description,
  brand,
  category,
  concentration,
  gender,
  notes,
  price,
  salePrice,
  discount,
  rating,
  reviewsCount,
  "image": coalesce(imageUpload.asset->url, image),
  "images": select(count(imagesUploads[defined(asset)]) > 0 => imagesUploads[defined(asset)].asset->url, images),
  inStock,
  isBestseller,
  isNewArrival,
  hotspot { x, y }
`;

export async function getPerfumes() {
  try {
    const query = `*[_type == "product"] | order(_createdAt desc) { ${PRODUCT_FIELDS} }`;
    return (await client.fetch(query)) || [];
  } catch (err) {
    console.error('Sanity query failed for products:', err);
    return [];
  }
}

export async function getPerfumeBySlug(slug) {
  try {
    const query = `*[_type == "product" && slug.current == $slug][0] { ${PRODUCT_FIELDS} }`;
    return (await client.fetch(query, { slug })) || null;
  } catch (err) {
    console.error(`Sanity query failed for slug ${slug}:`, err);
    return null;
  }
}

export async function searchPerfumes(term) {
  if (!term || term.trim().length < 2) return [];

  try {
    const query = `*[_type == "product" && title match $q][0...5] { "id": _id, title, "slug": slug.current, "image": coalesce(imageUpload.asset->url, image) }`;
    return (await client.fetch(query, { q: `*${term.trim()}*` })) || [];
  } catch (err) {
    console.error('Sanity search failed:', err);
    return [];
  }
}

export async function getSiteSettings() {
  try {
    const query = `*[_type == "siteSettings"][0] {
      ...,
      "logo": logoUpload.asset->url,
      heroSlides[] {
        ...,
        "image": coalesce(imageUpload.asset->url, imageUrl)
      },
      scentCategories[] {
        ...,
        "image": coalesce(imageUpload.asset->url, imageUrl)
      },
      whyChooseUs[] {
        ...,
        "iconUploadUrl": iconUpload.asset->url
      },
      "shopTheLookImage": coalesce(shopTheLookImageUpload.asset->url, shopTheLookImageUrl)
    }`;
    return (await client.fetch(query)) || null;
  } catch (err) {
    console.error('Failed to fetch site settings:', err);
    return null;
  }
}

export async function getOrders() {
  try {
    const query = `*[_type == "order"] | order(_createdAt desc) {
      _id,
      orderId,
      customerName,
      email,
      phone,
      totalAmount,
      paymentStatus,
      paymentMethod,
      shippingAddress,
      _createdAt
    }`;
    return (await client.fetch(query)) || [];
  } catch (err) {
    console.error('Failed to fetch orders:', err);
    return [];
  }
}
