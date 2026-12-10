import Link from 'next/link';
import { Cpu, Gamepad2, Glasses, Users } from 'lucide-react';
import { Footer } from '@/components/marketing/Footer';

const SOLUTIONS = [
  {
    title: 'PS5 & Console Lounges',
    icon: Gamepad2,
    summary: 'Manage per-pod hourly rates, multiplayer player counts, controller notes, and walk-in conversions.',
  },
  {
    title: 'RTX PC Gaming Cafés',
    icon: Cpu,
    summary: 'Track GPU rig specs, high-refresh availability, tournament brackets, and automated session extensions.',
  },
  {
    title: 'VR Gaming Arenas',
    icon: Glasses,
    summary: 'Schedule play-bay sessions with strict interval checks, safety maintenance blocks, and QR check-ins.',
  },
  {
    title: 'Multi-Branch Franchises',
    icon: Users,
    summary: 'Operate independent storefronts under /z/[slug] with isolated data, scoped Branch Admins, and Super Admin oversight.',
  },
];

export default function SolutionsPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">Solutions</div>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Tailored for every gaming venue format.
        </h1>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {SOLUTIONS.map((sol) => {
            const Icon = sol.icon;
            return (
              <div key={sol.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
                <Icon className="h-6 w-6 text-[#5e6ad2]" />
                <h2 className="mt-4 text-xl font-semibold">{sol.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#8e8e98]">{sol.summary}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12">
          <Link href="/login" className="rounded-full bg-[#f5f5f7] px-6 py-3 text-xs font-semibold text-[#050507]">
            Get Started
          </Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
