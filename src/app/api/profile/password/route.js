import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { User, StudentProfile } from '@/models/models';

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await connectDB();
    let profile = await StudentProfile.findOne({ userId: auth.user.id }).lean();
    if (!profile) {
      profile = await StudentProfile.create({ userId: auth.user.id });
    }

    return NextResponse.json({ user: auth.user, profile });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to load profile' },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();
    const fullName = (body.fullName || '').trim();
    if (!fullName) {
      return NextResponse.json(
        { error: 'Full Name cannot be empty.' },
        { status: 400 }
      );
    }

    await connectDB();

    const updatedUser = await User.findByIdAndUpdate(
      auth.user.id,
      { fullName },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    const updatedProfile = await StudentProfile.findOneAndUpdate(
      { userId: auth.user.id },
      {
        avatarUrl: body.avatarUrl ?? '',
        educationLevel: body.educationLevel || 'Matric (SSC)',
        className: body.className || 'Class 9',
        boardName: body.boardName || 'FBISE',
        subjects: Array.isArray(body.subjects) ? body.subjects : [],
        institution: (body.institution || '').trim(),
      },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json({
      message: 'Profile updated successfully.',
      user: {
        id: updatedUser._id.toString(),
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        role: updatedUser.role,
        createdAt: updatedUser.createdAt,
      },
      profile: updatedProfile,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update profile' },
      { status: 500 }
    );
  }
}