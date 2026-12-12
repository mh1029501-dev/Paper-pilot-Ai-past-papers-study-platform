import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { StudentProfile } from '@/models/models';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        profile: null,
      });
    }

    const profile = await StudentProfile.findOne({ userId: user.id }).lean();
    return NextResponse.json({
      authenticated: true,
      user,
      profile: profile || null,
    });
  } catch (err) {
    return NextResponse.json(
      { authenticated: false, user: null, profile: null, error: err.message },
      { status: 500 }
    );
  }
}