import { handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

async function verifyAdminToken(token) {
  if (!token) {
    throw new Error('Unauthorized: Admin login required.');
  }

  const res = await fetch(`${API_BASE}/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error('Unauthorized: Invalid or expired admin session.');
  }

  const data = await res.json().catch(() => ({}));
  const role = data?.role || data?.user?.role;

  if (role !== 'ADMIN') {
    throw new Error('Forbidden: Only admins can upload files.');
  }

  return data?.user || data;
}

export async function POST(request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      {
        error:
          'BLOB_NOT_CONFIGURED: Vercel Blob store is not connected yet. Connect a Public Blob store in Vercel Dashboard -> Storage.',
      },
      { status: 503 },
    );
  }

  const body = await request.json();

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const authHeader = request.headers.get('authorization') || '';
        let token = authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : '';

        if (!token && clientPayload) {
          try {
            const parsed = JSON.parse(clientPayload);
            token = parsed?.token || '';
          } catch {
            // ignore invalid JSON payload
          }
        }

        const admin = await verifyAdminToken(token);

        return {
          allowedContentTypes: [
            'application/pdf',
            'video/mp4',
            'video/webm',
            'video/quicktime',
            'video/x-matroska',
            'video/x-msvideo',
            'image/jpeg',
            'image/png',
            'image/webp',
            'application/octet-stream',
          ],
          maximumSizeInBytes: 1024 * 1024 * 1024, // 1 GB per file (multipart supported)
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            adminId: admin?.id || admin?._id || 'admin',
            adminEmail: admin?.email || 'admin@paperpilot.ai',
            pathname,
          }),
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.log('PaperPilot Blob uploaded:', blob.url);
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Upload authorization failed' },
      { status: 400 },
    );
  }
}