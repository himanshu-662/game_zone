'use client';

import { useEffect, useState } from 'react';
import { AccountShell } from '@/components/customer/AccountShell';

interface RefundRow {
  id: string;
  bookingId: string;
  amountInr: number;
  reason: string;
  status: string;
  createdAt: string;
}

export default function AccountRefundsPage() {
  const [refunds, setRefunds] = useState<RefundRow[]>([]);

  useEffect(() => {
    fetch('/api/account')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setRefunds(d?.refundRequests ?? []));
  }, []);

  return (
    <AccountShell title="Refund History" subtitle="Track policy-based refund requests and approvals.">
      <div className="space-y-3">
        {refunds.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 text-sm text-[#8e8e98]">No refund requests.</div>
        ) : (
          refunds.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-xs">
              <div>
                <div className="font-semibold text-[#f5f5f7]">Refund ₹{r.amountInr} — Booking {r.bookingId}</div>
                <div className="mt-1 text-[#8e8e98]">{r.reason} &middot; {new Date(r.createdAt).toLocaleString()}</div>
              </div>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-semibold uppercase text-amber-300">
                {r.status}
              </span>
            </div>
          ))
        )}
      </div>
    </AccountShell>
  );
}
