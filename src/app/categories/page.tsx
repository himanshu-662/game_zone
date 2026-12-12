import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowLeft, ArrowUpRight, Cpu, Gamepad2, Glasses, Users } from 'lucide-react';
import { Footer } from '@/components/marketing/Footer';
import { hydrateDbFromSupabase } from '@/lib/db/store';

export const instant = false;

export default async function CategoriesPage() {
  await connection();
  const db = await hydrateDbFromSupabase();
  const approvedZoneIds = new Set(db.gamingZones.filter((z) => z.status === 'approved').map((z) => z.id));
  const liveStations = db.stations.filter((s) => approvedZoneIds.has(s.zoneId) && s.status === 'available');

  const countByType = (type: string) => liveStations.filter((s) => s.type === type).length;
  const minRateByType = (type: string) => {
    const matching = liveStations.filter((s) => s.type === type);
    return matching.length ? Math.min(...matching.map((s) => s.hourlyRateInr)) : 199;
  };

  const categories = [
    {
      id: 'ps5',
      title: 'PS5 Gaming',
      specs: '4K 120Hz OLED · DualSense Edge · 1–4 Players',
      desc: 'Sound-isolated console pods with per-pod hourly pricing, couch multiplayer capacity, and instant QR check-in.',
      icon: Gamepad2,
      count: countByType('ps5'),
      rate: minRateByType('ps5'),
      href: '/z/cyber-arena/stations?type=ps5',
    },
    {
      id: 'pc',
      title: 'RTX PC Gaming',
      specs: 'RTX 4080 · 240Hz IPS · i9-14900K · 1Gbps Fiber',
      desc: 'Tournament-calibrated competitive rigs for Valorant, CS2, F1 24, and LAN events with live session extensions.',
      icon: Cpu,
      count: countByType('pc'),
      rate: minRateByType('pc'),
      href: '/z/cyber-arena/stations?type=pc',
    },
    {
      id: 'vr',
      title: 'VR Arenas',
      specs: 'Meta Quest 3 · PCVR Link · 3×3m Playspace',
      desc: 'Room-scale motion bays protected by strict interval-overlap locking and maintenance status controls.',
      icon: Glasses,
      count: countByType('vr'),
      rate: minRateByType('vr'),
      href: '/z/nebula-vr/stations?type=vr',
    },
    {
      id: 'multi',
      title: 'Multiplayer Rooms',
      specs: 'Private Squad Booths · Configurable Player Surcharge',
      desc: 'Group reservation support with server-side player count validation and automatic membership discounts.',
      icon: Users,
      count: liveStations.filter((s) => (s.maxPlayers ?? 1) > 1).length,
      rate: liveStations.length ? Math.min(...liveStations.map((s) => s.hourlyRateInr)) : 199,
      href: '/venues',
    },
  ];

  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-12">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            Hardware Categories
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Every rig class, calibrated &amp; bookable by the hour.
          </h1>
          <p className="max-w-2xl text-sm text-[#8e8e98]">
            Live hardware availability aggregated across all approved GameZone branches.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#09090f] p-7 space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#5e6ad2]/30 bg-[#5e6ad2]/15 text-[#a5b4fc]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-[#050507] px-3 py-1 text-xs text-[#c7c7d1] tabular-nums">
                      {cat.count} ready stations · From ₹{cat.rate}/hr
                    </span>
                  </div>
                  <h2 className="text-2xl font-semibold text-[#f5f5f7]">{cat.title}</h2>
                  <p className="font-mono text-xs text-[#a5b4fc]">{cat.specs}</p>
                  <p className="text-sm leading-relaxed text-[#8e8e98]">{cat.desc}</p>
                </div>

                <Link
                  href={cat.href}
                  className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#f5f5f7] px-5 py-2.5 text-xs font-semibold text-[#050507] hover:bg-white"
                >
                  Browse {cat.title} <ArrowUpRight className="h-3.5 w-3.5" />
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
