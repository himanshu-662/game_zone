'use client';

import { useEffect, useState } from 'react';
import { AccountShell } from '@/components/customer/AccountShell';

interface TxnRow {
  id: string;
  bookingId: string | null;
  type: string;
  amountInr: number;
  gateway: string;
  gatewayRef: string;
  status: string;
  createdAt: string;
}

export default function AccountPaymentsPage() {
  const [txns, setTxns] = useState<TxnRow[]>([]);

  useEffect(() => {
    fetch('/api/account')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setTxns(d?.transactions ?? []));
  }, []);

  return (
    <AccountShell title="Payment History" subtitle="All booking, membership, and tournament transactions.">
      <div className="space-y-3">
        {txns.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 text-sm text-[#8e8e98]">No transactions yet.</div>
        ) : (
          txns.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-xs tabular-nums">
              <div>
                <div className="font-semibold text-[#f5f5f7] uppercase">{t.type.replace('_', ' ')}</div>
                <div className="mt-1 text-[#8e8e98] font-mono">{t.gateway.toUpperCase()} &middot; {t.gatewayRef} &middot; {new Date(t.createdAt).toLocaleString()}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-[#f5f5f7]">₹{t.amountInr}</div>
                <div className="text-emerald-400 uppercase">{t.status}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </AccountShell>
  );
}
