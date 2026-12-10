import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import { holdSlotInDb } from '@/lib/services/booking';
import { createBookingSchema } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const parsed = createBookingSchema.parse(body);

    const result = await mutateDbAsync((db) =>
      holdSlotInDb(db, {
        zoneId: parsed.zoneId,
        stationId: parsed.stationId,
        customerId: session?.userId ?? null,
        customerName: parsed.customerName,
        customerPhone: parsed.customerPhone,
        playerCount: parsed.playerCount,
        isWalkIn: false,
        startTimeIso: parsed.startTime,
        durationHours: parsed.durationHours,
        paymentMethod: parsed.paymentMethod,
        membershipId: parsed.membershipId ?? null,
        promoCode: parsed.promoCode ?? null,
        notes: parsed.notes,
      })
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
