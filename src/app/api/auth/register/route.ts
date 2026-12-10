import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { hashPassword } from '@/lib/auth/crypto';
import { createSessionCookie } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { registerSchema, type Profile } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const email = parsed.email.trim().toLowerCase();

    const user = await mutateDbAsync((db) => {
      const existing = db.profiles.find((p) => p.email.toLowerCase() === email);
      if (existing) {
        return null;
      }
      const created: Profile = {
        id: `user-${randomUUID().slice(0, 8)}`,
        email,
        fullName: parsed.fullName.trim(),
        phone: parsed.phone.trim(),
        role: 'customer', // Public registration is strictly restricted to Customer accounts
        permissions: [],
        assignedZoneId: null,
        isSuspended: false,
        knownDevices: [],
        passwordHash: hashPassword(parsed.password),
        createdAt: new Date().toISOString(),
      };
      db.profiles.push(created);
      return created;
    });

    if (!user) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    await createSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
