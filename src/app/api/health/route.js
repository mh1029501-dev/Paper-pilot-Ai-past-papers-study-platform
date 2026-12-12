import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/db';

export async function GET() {
  try {
    await connectDB();
    return NextResponse.json({
      ok: true,
      message: 'MongoDB connected successfully!',
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Database connection failed' },
      { status: 500 }
    );
  }
}