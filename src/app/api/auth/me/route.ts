import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { readDbAsync } from '@/lib/db/store';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const db = await readDbAsync();
  const profile = db.profiles.find((p) => p.id === session.userId);
  if (!profile || profile.isSuspended) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({
    user: {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      phone: profile.phone,
      role: profile.role,
      permissions: profile.permissions,
      assignedZoneId: profile.assignedZoneId,
    },
  });
}
