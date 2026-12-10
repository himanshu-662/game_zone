import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { requireRole } from '@/lib/services/tenant';

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: z.string().min(8).max(20),
});

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['customer', 'admin', 'super_admin']);
    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);

    const updated = await mutateDbAsync((db) => {
      const profile = db.profiles.find((p) => p.id === user.userId);
      if (!profile) return null;
      profile.fullName = parsed.fullName.trim();
      profile.phone = parsed.phone.trim();
      return {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        phone: profile.phone,
        role: profile.role,
      };
    });

    if (!updated) {
      return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
