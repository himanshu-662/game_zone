'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, Crown } from 'lucide-react';
import type { GamingZone } from '@/lib/types';

export default function ZonePassesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-6 py-16 text-sm text-[#8e8e98]">Loading passes...</div>}>
      <ZonePassesInner />
    </Suspense>
  );
}

function ZonePassesInner() {
  const { slug } = useParams<{ slug: string }>();
  const [zone, setZone] = useState<GamingZone | null>(null);
  const [config, setConfig] = useState<{ feeInr: number; discountPct: number; defaultMembershipDays: number; defaultMembershipUsageLimit: number } | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch(`/api/zones/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setZone(d.zone);
          setConfig(d.partnershipConfig);
        }
      });
  }, [slug]);

  async function activate() {
    if (!zone) return;
    const res = await fetch('/api/memberships', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zoneId: zone.id, payerModel: 'player' }),
    });
    const d = await res.json();
    setMsg(res.ok ? `Membership ${d.membership.id} activated!` : d.error || 'Sign in as customer first.');
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 space-y-6">
      <Link href={`/z/${slug}`} className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {zone?.name ?? 'Branch'}
      </Link>

      <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
          <Crown className="h-4 w-4" /> Partnership Membership
        </div>
        <h1 className="text-2xl font-semibold text-[#f5f5f7]">{zone?.name ?? 'Branch'} Membership Pass</h1>
        {config ? (
          <>
            <p className="text-sm text-[#8e8e98]">
              Fee: <strong className="text-[#f5f5f7]">₹{config.feeInr}</strong> &middot; Discount:{' '}
              <strong className="text-[#f5f5f7]">{config.discountPct}% off</strong> &middot; Limit:{' '}
              {config.defaultMembershipUsageLimit} uses / {config.defaultMembershipDays} days.
            </p>
            <button onClick={activate} className="rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]">
              Activate Membership
            </button>
          </>
        ) : (
          <p className="text-sm text-[#8e8e98]">Partnership memberships are not enabled for this branch.</p>
        )}
        {msg && <p className="text-xs text-emerald-300">{msg}</p>}
      </div>
    </div>
  );
}
