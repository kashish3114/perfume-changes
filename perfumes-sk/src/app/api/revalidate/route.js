import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get('secret') || request.headers.get('x-revalidate-secret');

    const configuredSecret = process.env.SANITY_REVALIDATE_SECRET;

    if (!configuredSecret) {
      console.warn('SANITY_REVALIDATE_SECRET environment variable is not defined.');
      return NextResponse.json({ message: 'Revalidation token not configured on server' }, { status: 500 });
    }

    if (secret !== configuredSecret) {
      console.warn('Unauthorized revalidation request received.');
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ message: 'Invalid JSON body' }, { status: 400 });
    }

    const { _type, slug } = body;
    const revalidatedPaths = [];

    console.log(`Received Sanity webhook: _type=${_type}, slug=${slug}`);

    if (_type === 'product') {
      // Revalidate Home page (contains bestseller/new arrival/featured sliders)
      revalidatePath('/');
      revalidatedPaths.push('/');

      // Revalidate Shop page (contains product lists)
      revalidatePath('/shop');
      revalidatedPaths.push('/shop');

      // Revalidate specific product page if slug is provided
      if (slug) {
        revalidatePath(`/product/${slug}`);
        revalidatedPaths.push(`/product/${slug}`);
      }
    } else if (_type === 'siteSettings') {
      // Revalidate entire layout to update layout-wide site settings (logo, title, header/footer, etc.)
      revalidatePath('/', 'layout');
      revalidatedPaths.push('all (layout)');
    } else {
      // For any other content type, fallback to revalidating home and shop just in case
      revalidatePath('/');
      revalidatePath('/shop');
      revalidatedPaths.push('/', '/shop');
    }

    return NextResponse.json({
      revalidated: true,
      paths: revalidatedPaths,
      now: Date.now(),
    });
  } catch (err) {
    console.error('Error during on-demand revalidation:', err);
    return NextResponse.json({ message: err.message }, { status: 500 });
  }
}

// Support manual GET requests for quick troubleshooting / manual revalidation
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get('secret');
    const path = searchParams.get('path');

    const configuredSecret = process.env.SANITY_REVALIDATE_SECRET;

    if (!configuredSecret) {
      return NextResponse.json({ message: 'Revalidation token not configured on server' }, { status: 500 });
    }

    if (secret !== configuredSecret) {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }

    if (!path) {
      return NextResponse.json({ message: 'Path parameter is required for manual revalidation' }, { status: 400 });
    }

    // Call revalidatePath with optional layout type if passed
    const isLayout = searchParams.get('layout') === 'true';
    if (isLayout) {
      revalidatePath(path, 'layout');
    } else {
      revalidatePath(path);
    }

    return NextResponse.json({
      revalidated: true,
      path,
      layout: isLayout,
      now: Date.now(),
    });
  } catch (err) {
    return NextResponse.json({ message: err.message }, { status: 500 });
  }
}
