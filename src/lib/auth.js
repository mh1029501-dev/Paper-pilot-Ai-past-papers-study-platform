import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { connectDB } from './db';
import { User } from '../models/models';

export const COOKIE_NAME = 'paperpilot_session';

function getSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is missing in environment variables');
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.userId) return null;

  await connectDB();
  const user = await User.findById(payload.userId).select('-passwordHash').lean();
  if (!user || !user.isActive) return null;

  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'Unauthorized. Please login first.', status: 401, user: null };
  }
  return { error: null, status: 200, user };
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'Unauthorized. Please login first.', status: 401, user: null };
  }
  if (user.role !== 'ADMIN') {
    return { error: 'Forbidden. Admin access required.', status: 403, user: null };
  }
  return { error: null, status: 200, user };
}