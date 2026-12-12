import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { hashPassword, signSessionToken, COOKIE_NAME } from '@/lib/auth';
import { User, StudentProfile } from '@/models/models';

export async function POST(req) {
  try {
    const body = await req.json();
    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const confirmPassword = body.confirmPassword || '';
    const className = body.className || 'Class 9';
    const boardName = body.boardName || 'FBISE';
    const educationLevel =
      className === 'Class 11' || className === 'Class 12'
        ? 'Intermediate (HSSC)'
        : 'Matric (SSC)';

    if (!fullName || !email || !password || !confirmPassword) {
      return NextResponse.json(
        { error: 'All fields are required.' },
        { status: 400 }
      );
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: 'Passwords do not match.' },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Public registration ALWAYS assigns STUDENT role (never ADMIN)
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role: 'STUDENT',
      isActive: true,
    });

    const profile = await StudentProfile.create({
      userId: user._id,
      educationLevel,
      className,
      boardName,
      subjects: ['Physics', 'Mathematics'],
      institution: '',
    });

    const token = await signSessionToken({
      userId: user._id.toString(),
      role: user.role,
    });

    const response = NextResponse.json(
      {
        message: 'Account created successfully.',
        user: {
          id: user._id.toString(),
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
        profile,
      },
      { status: 201 }
    );

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Registration failed.' },
      { status: 500 }
    );
  }
}