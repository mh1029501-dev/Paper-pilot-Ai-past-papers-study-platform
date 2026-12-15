import crypto from 'crypto';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// In-memory cache for verified (tokenHash + bookId) -> { pdfUrl, fileName, expiresAt }
// Prevents hitting the NestJS backend 15-20 times during HTTP Range chunk streaming
const pdfSourceCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getApiBase() {
  const raw =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.BACKEND_API_URL ||
    'http://localhost:4000/api';
  return raw.replace(/\/+$/, '');
}

function getCacheKey(token, bookId) {
  const tokenHash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex')
    .slice(0, 24);
  return `${tokenHash}:${bookId}`;
}

async function resolvePdfSource(bookId, authHeader) {
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const cacheKey = getCacheKey(token, bookId);
  const cached = pdfSourceCache.get(cacheKey);

  if (cached && Date.now() < cached.expiresAt) {
    return cached;
  }

  const apiBase = getApiBase();
  const sourceRes = await fetch(
    `${apiBase}/textbook-quiz/books/${encodeURIComponent(bookId)}/pdf-source`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    },
  );

  if (!sourceRes.ok) {
    const errText = await sourceRes.text().catch(() => '');
    const error = new Error(
      errText || `Failed to authorize textbook PDF (${sourceRes.status})`,
    );
    error.status = sourceRes.status;
    throw error;
  }

  const data = await sourceRes.json();
  const pdfUrl = data?.pdfUrl || data?.fileUrl || data?.url || '';
  if (!pdfUrl) {
    const error = new Error('Uploaded textbook PDF URL not found.');
    error.status = 404;
    throw error;
  }

  const entry = {
    pdfUrl,
    fileName: data?.fileName || 'textbook.pdf',
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  // Keep memory bounded
  if (pdfSourceCache.size > 200) {
    const oldestKey = pdfSourceCache.keys().next().value;
    if (oldestKey) pdfSourceCache.delete(oldestKey);
  }
  pdfSourceCache.set(cacheKey, entry);

  return entry;
}

function extractAuthHeader(request) {
  const headerAuth = request.headers.get('authorization');
  if (headerAuth && headerAuth.trim()) return headerAuth.trim();

  const { searchParams } = new URL(request.url);
  const queryToken = searchParams.get('token');
  if (queryToken && queryToken.trim()) return `Bearer ${queryToken.trim()}`;

  return '';
}

async function handlePdfProxy(request, method) {
  try {
    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId')?.trim();

    if (!bookId) {
      return NextResponse.json(
        { message: 'Missing bookId parameter.' },
        { status: 400 },
      );
    }

    const authHeader = extractAuthHeader(request);
    if (!authHeader) {
      return NextResponse.json(
        { message: 'Authentication required to read textbook PDF.' },
        { status: 401 },
      );
    }

    const { pdfUrl, fileName } = await resolvePdfSource(bookId, authHeader);

    const upstreamHeaders = {};
    const rangeHeader = request.headers.get('range');
    if (rangeHeader && method === 'GET') {
      upstreamHeaders.Range = rangeHeader;
    }

    const upstreamRes = await fetch(pdfUrl, {
      method,
      headers: upstreamHeaders,
      cache: 'no-store',
    });

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      return NextResponse.json(
        { message: `Unable to fetch textbook PDF (${upstreamRes.status}).` },
        { status: upstreamRes.status === 404 ? 404 : 502 },
      );
    }

    const responseHeaders = new Headers();
    responseHeaders.set('Content-Type', 'application/pdf');
    responseHeaders.set(
      'Content-Disposition',
      `inline; filename="${fileName.replace(/"/g, '')}"`,
    );
    responseHeaders.set(
      'Accept-Ranges',
      upstreamRes.headers.get('accept-ranges') || 'bytes',
    );
    responseHeaders.set('Cache-Control', 'private, max-age=3600');

    const contentLength = upstreamRes.headers.get('content-length');
    if (contentLength) {
      responseHeaders.set('Content-Length', contentLength);
    }

    const contentRange = upstreamRes.headers.get('content-range');
    if (contentRange) {
      responseHeaders.set('Content-Range', contentRange);
    }

    const etag = upstreamRes.headers.get('etag');
    if (etag) {
      responseHeaders.set('ETag', etag);
    }

    if (method === 'HEAD') {
      return new Response(null, {
        status: upstreamRes.status,
        headers: responseHeaders,
      });
    }

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (err) {
    const status = err?.status || 500;
    return NextResponse.json(
      { message: err?.message || 'Failed to stream textbook PDF.' },
      { status },
    );
  }
}

export async function GET(request) {
  return handlePdfProxy(request, 'GET');
}

export async function HEAD(request) {
  return handlePdfProxy(request, 'HEAD');
}