import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { createBookingInDb } from '@/lib/services/booking';
import { requireRole, requireZoneAccess } from '@/lib/services/tenant';
import { createBookingSchema } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const user = requireRole(session, ['admin', 'super_admin']);
    const body = await request.json();
    const parsed = createBookingSchema.parse({ ...body, isWalkIn: true });

    const result = await mutateDbAsync((db) => {
      requireZoneAccess(db, user, parsed.zoneId);
      return createBookingInDb(db, {
        zoneId: parsed.zoneId,
        stationId: parsed.stationId,
        customerId: null,
        customerName: parsed.customerName,
        customerPhone: parsed.customerPhone,
        isWalkIn: true,
        startTimeIso: parsed.startTime,
        durationHours: parsed.durationHours,
        advancePaidInr: parsed.advancePaidInr,
        membershipId: parsed.membershipId ?? null,
        promoCode: parsed.promoCode ?? null,
        notes: parsed.notes,
      });
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
