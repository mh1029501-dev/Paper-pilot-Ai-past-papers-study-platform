import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { uploadFileToCloudinary } from '@/lib/cloudinary';
import { UploadedFile } from '@/models/models';

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const category = formData.get('category') || 'past-paper';

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Only PDF, JPG, PNG, and WEBP files are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File size must be under 10 MB.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cloudRes = await uploadFileToCloudinary(
      buffer,
      `paperpilot/${category}`,
      'auto'
    );

    await connectDB();
    const saved = await UploadedFile.create({
      userId: auth.user.id,
      url: cloudRes.secure_url,
      publicId: cloudRes.public_id,
      originalName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      category,
    });

    return NextResponse.json({
      file: saved,
      url: cloudRes.secure_url,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'File upload failed.' },
      { status: 500 }
    );
  }
}