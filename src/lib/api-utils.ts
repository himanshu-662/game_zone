import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { BookingConflictError } from '@/lib/services/booking';
import { PricingValidationError } from '@/lib/services/pricing';
import { AuthorizationError } from '@/lib/services/tenant';

export function handleApiError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof BookingConflictError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof PricingValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  console.error('API Error:', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
