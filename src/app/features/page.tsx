import Link from 'next/link';
import { CheckCircle2, Clock, Lock, QrCode } from 'lucide-react';
import { Footer } from '@/components/marketing/Footer';

const FEATURE_GROUPS = [
  {
    title: 'Slot Holds & Conflict Prevention',
    icon: Clock,
    items: [
      'Interval-overlap validation across the full booking duration',
      '5-minute server-enforced checkout holds with auto-expiry',
      'Operating hours & maintenance window enforcement',
      'Online + walk-in reservations on one unified timeline',
    ],
  },
  {
    title: 'Payments, QR Passes & Live Timers',
    icon: QrCode,
    items: [
      'UPI, PhonePe, Google Pay, and Card verification',
      'Idempotent payment webhooks with post-expiry recovery',
      'Opaque signed QR boarding passes for desk check-in',
      'Live session countdown synchronized between phone and desk',
    ],
  },
  {
    title: 'Multi-Tenant RBAC & Governance',
    icon: Lock,
    items: [
      'Strict branch-level tenant isolation',
      'Invitation-only Branch Admin onboarding with 2FA',
      'Granular per-permission checks enforced server-side',
      'Append-only audit logs, emergency maintenance, and DB backups',
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">Features</div>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Built for real gaming-zone operations.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-[#8e8e98]">
          Every workflow—from slot holds and UPI verification to QR check-in and refund approvals—runs on server-authoritative rules.
        </p>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {FEATURE_GROUPS.map((grp) => {
            const Icon = grp.icon;
            return (
              <div key={grp.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-7">
                <Icon className="h-5 w-5 text-[#5e6ad2]" />
                <h2 className="mt-4 text-lg font-semibold">{grp.title}</h2>
                <ul className="mt-5 space-y-3 text-xs text-[#8e8e98]">
                  {grp.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-14 flex flex-wrap gap-4">
          <Link href="/z/cyber-arena" className="rounded-full bg-[#f5f5f7] px-6 py-3 text-xs font-semibold text-[#050507]">
            Try Live Booking Flow
          </Link>
          <Link href="/pricing" className="rounded-full border border-white/15 px-6 py-3 text-xs font-semibold text-[#f5f5f7]">
            View Pricing
          </Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
