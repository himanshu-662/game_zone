import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { mutateDbAsync } from '@/lib/db/store';
import { confirmBookingPaymentInDb } from '@/lib/services/booking';

const confirmSchema = z.object({
  bookingId: z.string().min(1),
  paymentMethod: z.enum(['upi', 'phonepe', 'gpay', 'card', 'cash']),
  paidAmountInr: z.number().min(0),
  gatewayRef: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = confirmSchema.parse(body);

    const result = await mutateDbAsync((db) =>
      confirmBookingPaymentInDb(
        db,
        parsed.bookingId,
        parsed.paymentMethod,
        parsed.paidAmountInr,
        parsed.gatewayRef
      )
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
