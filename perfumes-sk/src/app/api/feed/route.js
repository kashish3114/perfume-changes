import { getPerfumes } from '../../../lib/sanity';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic'; // Ensures it fetches latest products

export async function GET(request) {
  const products = await getPerfumes();
  
  // Create base URL from request or hardcode if not available
  const baseUrl = new URL(request.url).origin;

  let csvContent = 'id,title,description,availability,condition,price,link,image_link\n';

  products.forEach((product) => {
    // Escape quotes and commas in strings
    const escapeCsv = (str) => {
      if (!str) return '';
      return '"' + String(str).replace(/"/g, '""') + '"';
    };

    const id = product.id || product._id || product.slug;
    const title = escapeCsv(product.title);
    const description = escapeCsv(product.description || product.title);
    const availability = product.inStock !== false ? 'in stock' : 'out of stock';
    const condition = 'new';
    const price = `${product.salePrice || product.price} INR`;
    const link = `${baseUrl}/product/${product.slug}`;
    const image_link = product.image || (product.images && product.images[0]) || '';

    csvContent += `${id},${title},${description},${availability},${condition},${price},${link},${image_link}\n`;
  });

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="product_catalog.csv"',
    },
  });
}
