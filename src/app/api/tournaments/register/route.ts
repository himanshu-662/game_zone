import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/api-utils';
import { getSession } from '@/lib/auth/session';
import { mutateDbAsync } from '@/lib/db/store';
import type { TournamentRegistration } from '@/lib/types';

const registerTournamentSchema = z.object({
  tournamentId: z.string().min(1),
  playerName: z.string().min(2).max(100),
  playerPhone: z.string().min(8).max(20),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const parsed = registerTournamentSchema.parse(body);

    const registration = await mutateDbAsync((db) => {
      const tournament = db.tournaments.find((t) => t.id === parsed.tournamentId);
      if (!tournament) {
        throw new Error('NOT_FOUND');
      }
      if (tournament.status !== 'upcoming') {
        throw new Error('CLOSED');
      }

      const existingCount = db.tournamentRegistrations.filter(
        (r) => r.tournamentId === tournament.id
      ).length;
      if (existingCount >= tournament.maxParticipants) {
        throw new Error('FULL');
      }

      const duplicate = db.tournamentRegistrations.some(
        (r) => r.tournamentId === tournament.id && r.playerPhone === parsed.playerPhone
      );
      if (duplicate) {
        throw new Error('DUPLICATE');
      }

      const created: TournamentRegistration = {
        id: `treg-${randomUUID().slice(0, 8)}`,
        zoneId: tournament.zoneId,
        tournamentId: tournament.id,
        customerId: session?.userId ?? null,
        playerName: parsed.playerName,
        playerPhone: parsed.playerPhone,
        paymentStatus: tournament.entryFeeInr > 0 ? 'paid' : 'waived',
        createdAt: new Date().toISOString(),
      };
      db.tournamentRegistrations.push(created);

      if (tournament.entryFeeInr > 0) {
        db.transactions.push({
          id: `txn-${randomUUID().slice(0, 8)}`,
          zoneId: tournament.zoneId,
          bookingId: null,
          membershipId: null,
          customerId: session?.userId ?? null,
          type: 'tournament_entry',
          amountInr: tournament.entryFeeInr,
          gateway: 'razorpay_test',
          gatewayRef: `tour_${randomUUID().slice(0, 8)}`,
          status: 'succeeded',
          createdAt: new Date().toISOString(),
        });
      }

      return created;
    });

    return NextResponse.json({ registration }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'NOT_FOUND') {
        return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 });
      }
      if (error.message === 'CLOSED') {
        return NextResponse.json({ error: 'Tournament registration is closed.' }, { status: 400 });
      }
      if (error.message === 'FULL') {
        return NextResponse.json({ error: 'Tournament is full.' }, { status: 409 });
      }
      if (error.message === 'DUPLICATE') {
        return NextResponse.json({ error: 'Phone number already registered for this tournament.' }, { status: 409 });
      }
    }
    return handleApiError(error);
  }
}
