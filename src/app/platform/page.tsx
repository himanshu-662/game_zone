import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, QrCode, ShieldCheck, Timer } from 'lucide-react';
import { Footer } from '@/components/marketing/Footer';

const ROLES = [
  {
    role: 'Customer App',
    badge: '/account',
    icon: Timer,
    points: [
      'Real-time availability check across the full session duration',
      '5-minute server-side hold lock during UPI / PhonePe / GPay checkout',
      'Signed QR boarding pass with live countdown & +1h extension check',
      'Self-service reschedule, cancellation, refunds & support tickets',
    ],
    href: '/account',
    cta: 'Open Customer Portal',
  },
  {
    role: 'Branch Admin Desk',
    badge: '/admin',
    icon: QrCode,
    points: [
      'Instant QR arrival verification & one-tap session start',
      'Live station telemetry: Available, Reserved, Occupied, Maintenance',
      'Walk-in booking creation & cash/UPI balance settlement',
      'Granular RBAC permissions enforced on every server action',
    ],
    href: '/admin',
    cta: 'Open Admin Desk',
  },
  {
    role: 'Super Admin Control',
    badge: '/super-admin',
    icon: ShieldCheck,
    points: [
      'Multi-branch creation, operating hours & plan tier governance',
      'Invite-only Admin onboarding with 2FA & device revocation',
      'Configurable pricing, holds, cancellation cutoffs & emergency lock',
      'Refund approval queue, audit logs & full JSON/PostgreSQL backups',
    ],
    href: '/super-admin',
    cta: 'Open Super Admin',
  },
];

export default function PlatformPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-12">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            Synchronized Floor OS
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            One timeline from mobile checkout to reception check-in.
          </h1>
          <p className="max-w-2xl text-sm text-[#8e8e98]">
            Customer, Branch Admin, and Super Admin dashboards read and mutate the exact same PostgreSQL-backed booking state with strict tenant isolation.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {ROLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.role}
                className="flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#09090f] p-7 space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-[#5e6ad2]" />
                    <span className="font-mono text-[11px] text-[#8e8e98]">{item.badge}</span>
                  </div>
                  <h2 className="text-xl font-semibold">{item.role}</h2>
                  <ul className="space-y-2.5 text-xs text-[#8e8e98]">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5e6ad2]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={item.href}
                  className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 px-5 py-2 text-xs font-medium text-[#f5f5f7] hover:bg-white/[0.05]"
                >
                  {item.cta} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
      <Footer />
    </div>
  );
}
