import { NextResponse } from 'next/server';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');
    const authHeader = request.headers.get('authorization') || '';

    if (!bookId) {
      return NextResponse.json(
        { message: 'bookId query parameter is required.' },
        { status: 400 },
      );
    }

    if (!authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Authentication required to view textbook PDF.' },
        { status: 401 },
      );
    }

    // Verify JWT and fetch PDF storage URL strictly on server-side
    const metaRes = await fetch(
      `${API_BASE}/textbook-quiz/books/${encodeURIComponent(bookId)}/pdf-source`,
      {
        headers: { Authorization: authHeader },
        cache: 'no-store',
      },
    );

    if (!metaRes.ok) {
      const errData = await metaRes.json().catch(() => ({}));
      return NextResponse.json(
        { message: errData.message || 'Unable to authorize textbook PDF.' },
        { status: metaRes.status },
      );
    }

    const { pdfUrl, title } = await metaRes.json();
    if (!pdfUrl) {
      return NextResponse.json(
        { message: 'PDF file URL not found for this book.' },
        { status: 404 },
      );
    }

    const upstream = await fetch(pdfUrl);
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { message: `Failed to fetch PDF file (HTTP ${upstream.status}).` },
        { status: 502 },
      );
    }

    const safeName = String(title || 'textbook').replace(/[^a-zA-Z0-9._-]/g, '_');

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${safeName}.pdf"`,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { message: err?.message || 'Error streaming textbook PDF.' },
      { status: 500 },
    );
  }
}