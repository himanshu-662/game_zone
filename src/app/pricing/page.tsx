import Link from 'next/link';
import { connection } from 'next/server';
import { CheckCircle2 } from 'lucide-react';
import { Footer } from '@/components/marketing/Footer';
import { readDbAsync } from '@/lib/db/store';

export const instant = false;

export default async function PricingPage() {
  await connection();
  const db = await readDbAsync();
  const { subscriptionPlans, platformSettings } = db;

  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">Pricing</div>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Configurable SaaS packages.
        </h1>
        <p className="mt-3 text-sm text-[#8e8e98]">
          All plan prices and billing intervals are configured by the Super Admin.
          {!platformSettings.billingEnabled && (
            <span className="ml-2 text-amber-300 font-medium">
              (Live subscription charging is currently disabled pending commercial approval.)
            </span>
          )}
        </p>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {subscriptionPlans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-3xl border p-8 flex flex-col justify-between ${
                plan.code === 'premium'
                  ? 'border-[#5e6ad2]/50 bg-[#5e6ad2]/[0.05]'
                  : 'border-white/[0.08] bg-white/[0.02]'
              }`}
            >
              <div>
                <h2 className="text-2xl font-semibold">{plan.name}</h2>
                <div className="mt-4 text-4xl font-semibold tabular-nums">
                  ₹{plan.priceInr}
                  <span className="text-sm font-normal text-[#8e8e98]"> / {plan.billingInterval}</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-[#8e8e98]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/login"
                className="mt-8 block w-full rounded-full bg-[#f5f5f7] py-3 text-center text-xs font-semibold text-[#050507] hover:bg-white transition"
              >
                Choose {plan.name}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
          <h3 className="text-lg font-semibold">Flexible Partnership Membership</h3>
          <p className="mt-2 text-sm text-[#8e8e98]">
            Currently configured at <strong className="text-[#f5f5f7]">₹{platformSettings.partnershipFeeInr}</strong> for{' '}
            <strong className="text-[#f5f5f7]">{platformSettings.partnershipDiscountPct}% off</strong> eligible slots
            (Payer model: <span className="font-mono">{platformSettings.partnershipPayerModel}</span>).
          </p>
        </div>
      </section>
      <Footer />
    </div>
  );
}
