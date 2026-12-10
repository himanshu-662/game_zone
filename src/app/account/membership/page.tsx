'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AccountShell } from '@/components/customer/AccountShell';

interface MembershipRow {
  id: string;
  zoneName: string;
  zoneSlug: string;
  discountPct: number;
  usedCount: number;
  usageLimit: number;
  expiryDate: string;
  status: string;
}

export default function AccountMembershipPage() {
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);

  useEffect(() => {
    fetch('/api/account')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMemberships(d?.memberships ?? []));
  }, []);

  return (
    <AccountShell title="Memberships" subtitle="Active partnership passes and remaining discounted uses.">
      <div className="grid gap-4 sm:grid-cols-2">
        {memberships.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 text-sm text-[#8e8e98]">
            No active memberships. Visit a Premium branch to activate one.
          </div>
        ) : (
          memberships.map((m) => (
            <div key={m.id} className="rounded-3xl border border-emerald-500/25 bg-emerald-500/5 p-6 text-xs space-y-2">
              <div className="flex justify-between items-center">
                <Link href={`/z/${m.zoneSlug}`} className="text-base font-semibold text-[#f5f5f7] hover:underline">{m.zoneName}</Link>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 uppercase font-semibold text-emerald-300">{m.status}</span>
              </div>
              <div className="text-[#8e8e98]">Discount: {m.discountPct}% off eligible stations</div>
              <div className="text-[#8e8e98]">Usage: {m.usedCount} / {m.usageLimit} &middot; Expires {new Date(m.expiryDate).toLocaleDateString()}</div>
              <div className="font-mono text-[#a5b4fc]">ID: {m.id}</div>
            </div>
          ))
        )}
      </div>
    </AccountShell>
  );
}
