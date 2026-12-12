'use client';

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Flame,
  Gamepad2,
  Glasses,
  MapPin,
  Megaphone,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Smartphone,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { SubscriptionPlan } from '@/lib/types';
import { MagneticButton } from './MagneticButton';
import { SpotlightSurface } from './SpotlightSurface';
import { FaqAccordion } from './marketing/FaqAccordion';
import { Footer } from './marketing/Footer';

export interface ShowcaseZone {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  city: string;
  address: string;
  openTime: string;
  closeTime: string;
  planCode: string;
  partnershipEnabled: boolean;
  facilities: string[];
  categories: string[];
  startingPriceInr: number;
  stationCount: number;
  gameCount: number;
  primaryColor: string;
}

export interface TrendingGameItem {
  id: string;
  title: string;
  platform: 'ps5' | 'pc' | 'vr' | 'multi';
  genre: string;
  coverUrl: string;
  isFeatured: boolean;
  primaryZoneSlug: string;
  primaryZoneName: string;
  zoneSlugs: string[];
}

export interface MarketingAnnouncement {
  id: string;
  kind: 'tournament' | 'promo';
  badge: string;
  title: string;
  subtitle: string;
  detail: string;
  imageUrl: string;
  ctaLabel: string;
  href: string;
}

interface HeroExperienceProps {
  zones: ShowcaseZone[];
  plans: SubscriptionPlan[];
  billingEnabled: boolean;
  totalStations: number;
  holdTtlMinutes: number;
  trendingGames: TrendingGameItem[];
  announcements: MarketingAnnouncement[];
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const GAMING_CATEGORIES = [
  {
    id: 'ps5',
    index: '01',
    title: 'PS5 Gaming',
    specs: '4K 120Hz OLED · DualSense Edge · 1–4 Players',
    desc: 'Sound-isolated console pods with per-pod hourly pricing, couch multiplayer capacity, and instant QR check-in.',
    icon: Gamepad2,
    href: '/z/cyber-arena/stations?type=ps5',
  },
  {
    id: 'pc',
    index: '02',
    title: 'RTX PC Gaming',
    specs: 'RTX 4080 · 240Hz IPS · i9-14900K · 1Gbps Fiber',
    desc: 'Tournament-calibrated competitive rigs for Valorant, CS2, and LAN events with live session extensions.',
    icon: Cpu,
    href: '/z/cyber-arena/stations?type=pc',
  },
  {
    id: 'vr',
    index: '03',
    title: 'VR Arenas',
    specs: 'Meta Quest 3 · PCVR Link · 3×3m Playspace',
    desc: 'Room-scale motion bays protected by strict interval-overlap locking and maintenance status controls.',
    icon: Glasses,
    href: '/z/cyber-arena/stations?type=vr',
  },
  {
    id: 'multi',
    index: '04',
    title: 'Multiplayer Rooms',
    specs: 'Private Squad Booths · Configurable Player Surcharge',
    desc: 'Group reservation support with server-side player count validation and automatic membership discounts.',
    icon: Users,
    href: '/z/cyber-arena/stations',
  },
];

const JOURNEY_STEPS = [
  { num: '01', title: 'Choose gaming zone', detail: 'Open any branch storefront under /z/[slug] with live operating hours.' },
  { num: '02', title: 'Select station', detail: 'Pick an available PS5, RTX PC, or VR bay—maintenance rigs are locked automatically.' },
  { num: '03', title: 'Choose date & time', detail: 'Server validates the entire duration interval against active holds and bookings.' },
  { num: '04', title: 'Confirm booking', detail: '5-minute temporary hold locks your rig while UPI, PhonePe, or Google Pay clears.' },
  { num: '05', title: 'Scan QR pass', detail: 'Present your digital boarding pass at the desk; admin scans to verify arrival.' },
  { num: '06', title: 'Start gaming', detail: 'Live session countdown runs in sync on your phone and the reception monitor.' },
];

const HERO_CAROUSEL_GAMES = [
  {
    id: 'hero-valorant',
    title: 'VALORANT',
    badge: 'Squad Tactical 5v5',
    platform: 'RTX 4080 · 240Hz',
    tagline: 'Lock in your squad on tournament-calibrated fiber rigs.',
    imageUrl: '/Hero_section/valoravt.png',
    imagePosition: 'object-center',
    accent: '#ff4655',
    href: '/z/cyber-arena/booking',
  },
  {
    id: 'hero-gta6',
    title: 'Grand Theft Auto VI',
    badge: 'Next-Gen Hype',
    platform: 'PS5 Pro · 4K OLED',
    tagline: 'Reserve flagship console pods ahead of the biggest launch of the decade.',
    imageUrl: '/Hero_section/GTA.png',
    imagePosition: 'object-center',
    accent: '#ec4899',
    href: '/z/cyber-arena/stations?type=ps5',
  },
  {
    id: 'hero-bgmi',
    title: 'BGMI',
    badge: 'Battle Royale India',
    platform: 'LAN Squads · Tournaments',
    tagline: 'Custom room scrims, weekend knockouts, and prize-pool arenas.',
    imageUrl: '/Hero_section/BGMI.png',
    imagePosition: 'object-center',
    accent: '#f59e0b',
    href: '/z/cyber-arena',
  },
  {
    id: 'hero-cs2',
    title: 'Counter-Strike 2',
    badge: 'Premier Ranked',
    platform: 'RTX PC · 1Gbps',
    tagline: 'Zero-jitter competitive PC stations with instant QR pass entry.',
    imageUrl: '/Hero_section/Counter-Strike_2.png',
    imagePosition: 'object-center',
    accent: '#5e6ad2',
    href: '/z/pixel-den/booking',
  },
  {
    id: 'hero-f124',
    title: 'F1 24',
    badge: 'Sim Racing',
    platform: 'RTX PC · Direct-Drive Wheel',
    tagline: 'High-refresh cockpit rigs calibrated for precision lap times.',
    imageUrl: '/Hero_section/F1_24.png',
    imagePosition: 'object-center',
    accent: '#38bdf8',
    href: '/z/nebula-vr/booking',
  },
  {
    id: 'hero-tekken8',
    title: 'Tekken 8',
    badge: '1v1 Arena Clash',
    platform: 'PS5 · DualSense Edge',
    tagline: 'Local couch multiplayer and double-elimination weekend brackets.',
    imageUrl: '/Hero_section/Tekken8.png',
    imagePosition: 'object-center',
    accent: '#ef4444',
    href: '/z/pixel-den/booking',
  },
];

export function HeroExperience({
  zones,
  plans,
  billingEnabled,
  totalStations,
  holdTtlMinutes,
  trendingGames,
  announcements,
}: HeroExperienceProps) {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReduced = Boolean(useReducedMotion());
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [activeCatIdx, setActiveCatIdx] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [syncView, setSyncView] = useState<'customer' | 'admin'>('customer');
  const [selectedPlanCode, setSelectedPlanCode] = useState<'standard' | 'premium'>('premium');
  const [venueFilter, setVenueFilter] = useState<'all' | 'ps5' | 'pc' | 'vr' | 'membership'>('all');
  const [venueQuery, setVenueQuery] = useState('');
  const [gamePlatformFilter, setGamePlatformFilter] = useState<'all' | 'ps5' | 'pc' | 'vr'>('all');
  const [activeAnnouncementIdx, setActiveAnnouncementIdx] = useState(0);

  useEffect(() => {
    if (carouselPaused || prefersReduced) return;
    const timer = setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % HERO_CAROUSEL_GAMES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [carouselPaused, prefersReduced]);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const canvasY = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 40]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, prefersReduced ? 1 : 0.25]);

  const activeSlide = HERO_CAROUSEL_GAMES[carouselIdx] ?? HERO_CAROUSEL_GAMES[0];
  const activeCategory = GAMING_CATEGORIES[activeCatIdx];
  const activeStep = JOURNEY_STEPS[activeStepIdx];
  const activePlan = plans.find((p) => p.code === selectedPlanCode) ?? plans[0];

  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      {/* 1. FULL-SCREEN NETFLIX-STYLE BILLBOARD CAROUSEL HERO */}
      <section
        ref={heroRef}
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        className="relative flex w-full flex-col justify-between overflow-hidden border-b border-white/[0.06] pt-4 pb-6 sm:min-h-[calc(100dvh-4rem)] sm:pt-6 sm:pb-0"
      >
        {/* Desktop/Tablet Full-Screen Animated Backdrop */}
        <motion.div style={{ y: canvasY }} className="hidden sm:block absolute inset-x-0 bottom-0 top-4 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.05 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
              className="absolute inset-0 h-full w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSlide.imageUrl}
                alt={`${activeSlide.title} full-screen backdrop`}
                className={`h-full w-full object-cover ${activeSlide.imagePosition}`}
              />
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Desktop Netflix-Style Directional Scrims */}
        <div className="pointer-events-none hidden sm:block absolute inset-0 z-10 bg-gradient-to-r from-[#050507] from-10% via-[#050507]/75 via-45% to-transparent" />
        <div className="pointer-events-none hidden sm:block absolute inset-0 z-10 bg-gradient-to-t from-[#050507] from-5% via-[#050507]/45 via-30% to-[#050507]/80" />

        {/* Mobile Dedicated 16:10 Carousel Stage (uncropped & vivid on phones) */}
        <div className="relative z-20 mx-auto w-full max-w-7xl px-4 sm:hidden">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0a0a0f] shadow-[0_16px_48px_rgba(0,0,0,0.6)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                className="absolute inset-0 h-full w-full"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeSlide.imageUrl}
                  alt={`${activeSlide.title} showcase`}
                  className={`h-full w-full object-cover ${activeSlide.imagePosition}`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507]/85 via-transparent to-[#050507]/30" />
              </motion.div>
            </AnimatePresence>
            <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050507]/80 px-2.5 py-1 text-[10px] font-medium text-[#f5f5f7] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: activeSlide.accent }} />
                {activeSlide.badge}
              </span>
              <span className="rounded-full border border-white/15 bg-[#050507]/80 px-2.5 py-1 font-mono text-[10px] text-[#a5b4fc] backdrop-blur-md">
                {activeSlide.platform}
              </span>
            </div>
            <div className="absolute bottom-3 left-3 right-3 z-10 flex items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a5b4fc]">
                  Now Featured
                </div>
                <div className="text-base font-semibold text-[#f5f5f7]">{activeSlide.title}</div>
              </div>
              <span className="rounded-full border border-white/15 bg-[#050507]/80 px-2.5 py-1 font-mono text-[10px] text-[#f5f5f7] backdrop-blur-md">
                {String(carouselIdx + 1).padStart(2, '0')}/{String(HERO_CAROUSEL_GAMES.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        {/* Subtle Ambient Accent Glow */}
        <div
          className="pointer-events-none absolute -left-24 top-1/3 z-10 h-[420px] w-[420px] rounded-full opacity-20 blur-[120px] transition-colors duration-700"
          style={{ backgroundColor: activeSlide.accent }}
        />

        {/* Center-Left Editorial Headline & Active Game Spotlight */}
        <div className="relative z-20 mx-auto my-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-10">
          <motion.div style={{ opacity: textOpacity }} className="max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
              className="mb-4 hidden sm:flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#c7c7d1]"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#050507]/70 px-3 py-1 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: activeSlide.accent }} />
                {activeSlide.badge}
              </span>
              <span className="rounded-full border border-white/15 bg-[#050507]/70 px-3 py-1 font-mono text-[10px] text-[#a5b4fc] backdrop-blur-md">
                {activeSlide.platform}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="text-3xl font-semibold tracking-[-0.035em] text-[#f5f5f7] sm:text-6xl xl:text-[4.35rem] leading-[1.04] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            >
              LEVEL UP YOUR
              <br />
              <span className="text-[#c7c7d1]">GAMING ZONE.</span>
            </motion.h1>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                className="mt-3 sm:mt-5 space-y-1.5"
              >
                <div className="hidden sm:block text-sm font-semibold uppercase tracking-[0.16em] text-[#a5b4fc]">
                  Now Featured · {activeSlide.title}
                </div>
                <p className="max-w-md text-sm leading-relaxed text-[#d4d4de] sm:text-base drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                  {activeSlide.tagline}
                </p>
              </motion.div>
            </AnimatePresence>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.25, ease: EASE_OUT_EXPO }}
              className="mt-5 sm:mt-8 flex flex-wrap items-center gap-3"
            >
              <MagneticButton href={activeSlide.href} variant="primary">
                Book {activeSlide.title} Rig
                <ArrowUpRight className="h-4 w-4" />
              </MagneticButton>
              <MagneticButton href="#zones" variant="secondary">
                Explore Arenas
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </motion.div>

            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs text-[#c7c7d1] tabular-nums">
              <div>
                <span className="font-semibold text-[#f5f5f7]">{zones.length}</span> active branches
              </div>
              <div>
                <span className="font-semibold text-[#f5f5f7]">{totalStations}</span> ready stations
              </div>
              <div>
                <span className="font-semibold text-[#f5f5f7]">{holdTtlMinutes}-min</span> checkout hold
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Netflix-Style Billboard Selector Rail */}
        <div className="relative z-20 mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 sm:pb-7 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-mono text-[#c7c7d1]">
              <span className="text-[#f5f5f7] font-semibold">
                {String(carouselIdx + 1).padStart(2, '0')}
              </span>
              <span className="text-white/30">/</span>
              <span>{String(HERO_CAROUSEL_GAMES.length).padStart(2, '0')}</span>
              <span className="ml-2 hidden sm:inline text-[#8e8e98]">
                {carouselPaused ? 'Paused' : 'Auto-playing'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous game"
                onClick={() =>
                  setCarouselIdx(
                    (prev) => (prev - 1 + HERO_CAROUSEL_GAMES.length) % HERO_CAROUSEL_GAMES.length
                  )
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#050507]/80 text-[#f5f5f7] backdrop-blur-md transition hover:border-white/50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={carouselPaused ? 'Play carousel' : 'Pause carousel'}
                onClick={() => setCarouselPaused((p) => !p)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#050507]/80 text-[#f5f5f7] backdrop-blur-md transition hover:border-white/50"
              >
                {carouselPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Next game"
                onClick={() =>
                  setCarouselIdx((prev) => (prev + 1) % HERO_CAROUSEL_GAMES.length)
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#050507]/80 text-[#f5f5f7] backdrop-blur-md transition hover:border-white/50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Compact 6-Tab Pill Bar on Mobile */}
          <div className="grid grid-cols-6 gap-1.5 sm:hidden">
            {HERO_CAROUSEL_GAMES.map((game, idx) => {
              const isActive = idx === carouselIdx;
              const shortLabel =
                game.title === 'Grand Theft Auto VI'
                  ? 'GTA VI'
                  : game.title === 'Counter-Strike 2'
                    ? 'CS2'
                    : game.title;
              return (
                <button
                  key={`${game.id}-mobile`}
                  type="button"
                  onClick={() => setCarouselIdx(idx)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition ${
                    isActive
                      ? 'border-white/50 bg-white/[0.1] text-[#f5f5f7]'
                      : 'border-white/10 bg-[#050507]/70 text-[#8e8e98]'
                  }`}
                >
                  <span className="w-full truncate text-[10px] font-medium leading-none">
                    {shortLabel}
                  </span>
                  <span
                    className={`mt-1.5 h-0.5 w-5 rounded-full transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-20'
                    }`}
                    style={{ backgroundColor: isActive ? game.accent : '#ffffff' }}
                  />
                </button>
              );
            })}
          </div>

          {/* Thumbnail Strip on Tablet/Desktop */}
          <div className="hidden sm:grid sm:grid-cols-6 gap-2.5">
            {HERO_CAROUSEL_GAMES.map((game, idx) => {
              const isActive = idx === carouselIdx;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => setCarouselIdx(idx)}
                  className={`group relative overflow-hidden rounded-xl border p-1.5 text-left backdrop-blur-md transition ${
                    isActive
                      ? 'border-white/60 bg-[#050507]/90 shadow-lg'
                      : 'border-white/10 bg-[#050507]/60 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#0a0a0f]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={game.imageUrl}
                      alt={game.title}
                      className={`h-full w-full object-cover ${game.imagePosition} transition duration-300 group-hover:scale-105`}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                    <span className="truncate text-[10px] font-medium text-[#f5f5f7]">
                      {game.title}
                    </span>
                  </div>
                  {isActive && (
                    <motion.div
                      layoutId="hero-carousel-progress"
                      className="mt-1 h-0.5 w-full rounded-full"
                      style={{ backgroundColor: game.accent }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1B. MARKETING, ANNOUNCEMENTS & TRENDING GAMES */}
      <section id="trending" className="border-t border-white/[0.06] bg-[#07070b]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-24 space-y-12 sm:space-y-14">
          {/* Live Announcements & Marketing Spotlight */}
          {announcements.length > 0 && (() => {
            const activeAnnouncement = announcements[activeAnnouncementIdx] ?? announcements[0];
            return (
              <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#050507] p-5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#5e6ad2]/40 bg-[#5e6ad2]/15 text-[#a5b4fc]">
                      <Megaphone className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
                        Live Drops &amp; Announcements
                      </div>
                      <div className="text-sm font-semibold text-[#f5f5f7]">
                        Tournaments, Grand Openings &amp; Venue Offers
                      </div>
                    </div>
                  </div>
                  <div className="flex w-full gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
                    {announcements.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveAnnouncementIdx(idx)}
                        className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                          idx === activeAnnouncementIdx
                            ? 'bg-[#f5f5f7] text-[#050507]'
                            : 'border border-white/10 bg-[#050507] text-[#8e8e98] hover:text-[#f5f5f7]'
                        }`}
                      >
                        {item.kind === 'tournament' ? 'Tournament' : 'Promo'} · {item.badge}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#5e6ad2]/30 bg-[#5e6ad2]/10 px-3 py-1 text-[11px] font-medium text-[#a5b4fc]">
                      {activeAnnouncement.kind === 'tournament' ? (
                        <Trophy className="h-3.5 w-3.5" />
                      ) : (
                        <Zap className="h-3.5 w-3.5" />
                      )}
                      {activeAnnouncement.badge}
                    </div>
                    <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#f5f5f7] sm:text-3xl">
                      {activeAnnouncement.title}
                    </h2>
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#8e8e98]">
                      {activeAnnouncement.subtitle}
                    </p>
                    <p className="text-sm leading-relaxed text-[#8e8e98] max-w-2xl">
                      {activeAnnouncement.detail}
                    </p>
                    <div className="pt-2">
                      <MagneticButton href={activeAnnouncement.href} variant="primary">
                        {activeAnnouncement.ctaLabel} <ArrowUpRight className="h-4 w-4" />
                      </MagneticButton>
                    </div>
                  </div>
                  {activeAnnouncement.imageUrl && (
                    <div className="lg:col-span-5">
                      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0a0a0f]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeAnnouncement.imageUrl}
                          alt={activeAnnouncement.title}
                          className="h-full w-full object-cover object-center"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507]/35 via-transparent to-transparent" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Trending Games Engaging Grid */}
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-[260px]">
                <div className="flex items-center justify-between gap-4 text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
                  <span className="inline-flex items-center gap-2">
                    <Flame className="h-3.5 w-3.5 text-[#5e6ad2]" />
                    Trending Games Now Playing
                  </span>
                  <Link href="/trending" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
                    View more &rarr;
                  </Link>
                </div>
                <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#f5f5f7] sm:text-4xl leading-[1.1]">
                  Jump into the most-booked titles across live arenas.
                </h2>
              </div>
              <div className="flex w-full gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
                {(
                  [
                    ['all', 'All Titles'],
                    ['ps5', 'PS5'],
                    ['pc', 'RTX PC'],
                    ['vr', 'VR Arenas'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGamePlatformFilter(key)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                      gamePlatformFilter === key
                        ? 'bg-[#f5f5f7] text-[#050507]'
                        : 'border border-white/10 bg-white/[0.02] text-[#8e8e98] hover:text-[#f5f5f7]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trendingGames
                .filter((g) => gamePlatformFilter === 'all' || g.platform === gamePlatformFilter)
                .slice(0, 4)
                .map((game, idx) => (
                  <motion.div
                    key={game.id}
                    initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.04, ease: EASE_OUT_EXPO }}
                  >
                    <SpotlightSurface className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#050507] transition hover:border-white/30">
                      <div className="relative aspect-[21/10] w-full overflow-hidden bg-[#0a0a0f]">
                        {game.coverUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={game.coverUrl}
                            alt={`${game.title} key art`}
                            className="h-full w-full object-cover object-center transition duration-500 ease-out group-hover:scale-105"
                          />
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507]/70 via-transparent to-transparent" />
                        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                          <span className="rounded-full border border-white/15 bg-[#050507]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#a5b4fc] backdrop-blur-sm">
                            {game.platform === 'pc' ? 'RTX PC' : game.platform.toUpperCase()}
                          </span>
                          {game.isFeatured && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-[#050507]/80 px-2.5 py-0.5 text-[10px] font-medium text-amber-300 backdrop-blur-sm">
                              <Flame className="h-3 w-3" /> Hot
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <h3 className="text-lg font-semibold tracking-tight text-[#f5f5f7]">
                            {game.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#8e8e98]">{game.genre}</p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-xs">
                          <span className="text-[#8e8e98]">
                            {game.zoneSlugs.length} {game.zoneSlugs.length === 1 ? 'venue' : 'venues'} live
                          </span>
                          <Link
                            href={`/z/${game.primaryZoneSlug}/booking`}
                            className="inline-flex items-center gap-1 font-medium text-[#f5f5f7] transition group-hover:text-[#a5b4fc]"
                          >
                            Book Rig <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </SpotlightSurface>
                  </motion.div>
                ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. PLATFORM OVERVIEW — INTERACTIVE LIVE SYNC SIMULATOR */}
      <section className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
              <span>Synchronized Floor OS</span>
              <Link href="/platform" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
                View more &rarr;
              </Link>
            </div>
            <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#f5f5f7] sm:text-5xl leading-[1.08]">
              One timeline from mobile checkout to reception check-in.
            </h2>
            <p className="text-sm leading-relaxed text-[#8e8e98] max-w-lg">
              Toggle between the Customer and Admin perspectives below to inspect how a single
              booking state stays locked across both screens.
            </p>
            <div className="inline-flex rounded-full border border-white/10 bg-white/[0.02] p-1">
              <button
                type="button"
                onClick={() => setSyncView('customer')}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  syncView === 'customer' ? 'bg-[#f5f5f7] text-[#050507]' : 'text-[#8e8e98]'
                }`}
              >
                Customer Phone
              </button>
              <button
                type="button"
                onClick={() => setSyncView('admin')}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  syncView === 'admin' ? 'bg-[#f5f5f7] text-[#050507]' : 'text-[#8e8e98]'
                }`}
              >
                Admin Desk
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={syncView}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                className="rounded-3xl border border-white/10 bg-white/[0.02] p-7 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 text-xs">
                  <span className="flex items-center gap-2 font-mono uppercase tracking-wider text-cyan-300">
                    <Smartphone className="h-4 w-4" />
                    {syncView === 'customer' ? 'Customer Pass View' : 'Branch Admin Monitor'}
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                    SYNCED
                  </span>
                </div>

                {syncView === 'customer' ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Station</span>
                      <span className="font-semibold text-[#f5f5f7]">PS5 Pro Pod 01</span>
                    </div>
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Payment</span>
                      <span className="text-emerald-400 font-semibold">UPI Verified &middot; ₹250</span>
                    </div>
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>QR Token</span>
                      <span className="font-mono text-[#a5b4fc]">GZ-SEED-BK1-QR</span>
                    </div>
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Live Timer</span>
                      <span className="font-mono text-emerald-300">01:42:18 remaining</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Pod Status</span>
                      <span className="font-semibold text-rose-300">OCCUPIED (QR Checked-In)</span>
                    </div>
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Next Slot Availability</span>
                      <span className="text-emerald-400 font-semibold">Open (Extension Eligible)</span>
                    </div>
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Admin Permission</span>
                      <span className="font-mono text-[#a5b4fc]">verify_qr + manage_sessions</span>
                    </div>
                    <div className="flex justify-between text-[#8e8e98]">
                      <span>Audit Trail</span>
                      <span className="text-[#f5f5f7]">Recorded with timestamp</span>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 3. GAMING CATEGORIES — INTERACTIVE SPLIT-STAGE (NO CARD GRID) */}
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mb-10 flex items-center justify-between text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            <span>Gaming Categories</span>
            <Link href="/categories" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
              View more &rarr;
            </Link>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 divide-y divide-white/[0.08]">
              {GAMING_CATEGORIES.map((cat, idx) => {
                const active = idx === activeCatIdx;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => setActiveCatIdx(idx)}
                    onClick={() => setActiveCatIdx(idx)}
                    className="flex w-full items-center justify-between py-5 text-left transition"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className={`font-mono text-xs ${active ? 'text-[#5e6ad2]' : 'text-[#8e8e98]'}`}>
                        {cat.index}
                      </span>
                      <span
                        className={`text-2xl font-semibold tracking-tight transition sm:text-3xl ${
                          active ? 'text-[#f5f5f7] translate-x-1' : 'text-[#8e8e98] hover:text-[#f5f5f7]'
                        }`}
                      >
                        {cat.title}
                      </span>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 transition ${
                        active ? 'text-[#f5f5f7] opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeCategory.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 space-y-5"
                >
                  <activeCategory.icon className="h-7 w-7 text-[#5e6ad2]" />
                  <div className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                    {activeCategory.specs}
                  </div>
                  <h3 className="text-2xl font-semibold text-[#f5f5f7]">{activeCategory.title}</h3>
                  <p className="text-sm leading-relaxed text-[#8e8e98]">{activeCategory.desc}</p>
                  <Link
                    href={activeCategory.href}
                    className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-5 py-2.5 text-xs font-semibold text-[#050507] hover:bg-white transition"
                  >
                    Browse {activeCategory.title}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* 4. KEY PLATFORM FEATURES — ASYMMETRIC SPOTLIGHT BENTO */}
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mb-10 flex items-center justify-between text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            <span>Core Capabilities</span>
            <Link href="/features" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
              View more &rarr;
            </Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-12">
            <SpotlightSurface className="lg:col-span-7 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
              <Zap className="h-5 w-5 text-cyan-400" />
              <h3 className="mt-4 text-xl font-semibold text-[#f5f5f7]">
                Interval-Exact Conflict Prevention &amp; 5-Min Holds
              </h3>
              <p className="mt-2 max-w-lg text-sm text-[#8e8e98]">
                Availability is verified across the entire requested duration. Checkout holds lock the
                rig for 5 minutes and release automatically if abandoned.
              </p>
            </SpotlightSurface>

            <SpotlightSurface className="lg:col-span-5 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
              <QrCode className="h-5 w-5 text-[#a5b4fc]" />
              <h3 className="mt-4 text-xl font-semibold text-[#f5f5f7]">QR Boarding Passes</h3>
              <p className="mt-2 text-sm text-[#8e8e98]">
                Opaque verification tokens scanned at the desk to start authoritative timers.
              </p>
            </SpotlightSurface>

            <SpotlightSurface className="lg:col-span-4 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-7">
              <Timer className="h-5 w-5 text-emerald-400" />
              <h3 className="mt-4 text-base font-semibold text-[#f5f5f7]">Live Countdowns</h3>
              <p className="mt-1.5 text-xs text-[#8e8e98]">
                Synchronized timers with next-slot extension checks.
              </p>
            </SpotlightSurface>

            <SpotlightSurface className="lg:col-span-4 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-7">
              <CheckCircle2 className="h-5 w-5 text-cyan-400" />
              <h3 className="mt-4 text-base font-semibold text-[#f5f5f7]">UPI &amp; Webhook Recovery</h3>
              <p className="mt-1.5 text-xs text-[#8e8e98]">
                Idempotent UPI, PhonePe, and Google Pay verification with post-expiry auto-refunds.
              </p>
            </SpotlightSurface>

            <SpotlightSurface className="lg:col-span-4 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-7">
              <ShieldCheck className="h-5 w-5 text-purple-400" />
              <h3 className="mt-4 text-base font-semibold text-[#f5f5f7]">Granular RBAC</h3>
              <p className="mt-1.5 text-xs text-[#8e8e98]">
                Invitation-only Branch Admins with server-enforced permissions and audit logs.
              </p>
            </SpotlightSurface>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS — INTERACTIVE TIMELINE SCRUBBER */}
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-6 py-24 space-y-8">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            <span>How It Works — Click Any Step</span>
            <Link href="/how-it-works" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
              View more &rarr;
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {JOURNEY_STEPS.map((st, idx) => (
              <button
                key={st.num}
                type="button"
                onClick={() => setActiveStepIdx(idx)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                  idx === activeStepIdx
                    ? 'bg-[#f5f5f7] text-[#050507] font-semibold'
                    : 'border border-white/10 text-[#8e8e98] hover:text-[#f5f5f7]'
                }`}
              >
                {st.num}. {st.title}
              </button>
            ))}
          </div>

          <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full bg-gradient-to-r from-[#5e6ad2] to-cyan-400"
              animate={{ width: `${((activeStepIdx + 1) / JOURNEY_STEPS.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <div className="flex flex-col justify-between gap-4 border-l-2 border-[#5e6ad2] pl-6 py-2 sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-xs text-[#a5b4fc]">STEP {activeStep.num}</div>
              <div className="mt-1 text-xl font-semibold text-[#f5f5f7]">{activeStep.title}</div>
              <p className="mt-1 text-sm text-[#8e8e98]">{activeStep.detail}</p>
            </div>
            <Link
              href={zones[0] ? `/z/${zones[0].slug}/booking` : '/login'}
              className="shrink-0 rounded-full border border-white/15 px-5 py-2 text-xs font-semibold text-[#f5f5f7] hover:bg-white hover:text-[#050507] transition"
            >
              Try this flow &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 6. ACTIVE VENUES — INTERACTIVE VENUE CATALOG */}
      <section id="zones" className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-6 py-24 space-y-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="flex-1">
              <div className="flex items-center justify-between gap-4 text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
                <span>Active Venues Catalog</span>
                <Link href="/venues" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
                  View more &rarr;
                </Link>
              </div>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#f5f5f7]">
                Explore {zones.length} gaming arenas
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                placeholder="Search city or venue..."
                value={venueQuery}
                onChange={(e) => setVenueQuery(e.target.value)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-[#f5f5f7] placeholder:text-[#8e8e98] focus:border-[#5e6ad2] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    ['ps5', 'PS5'],
                    ['pc', 'RTX PC'],
                    ['vr', 'VR'],
                    ['membership', 'Membership'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setVenueFilter(key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      venueFilter === key
                        ? 'bg-[#f5f5f7] text-[#050507]'
                        : 'border border-white/10 text-[#8e8e98] hover:text-[#f5f5f7]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {zones
              .filter((z) => {
                if (venueFilter === 'membership' && !z.partnershipEnabled) return false;
                if (
                  (venueFilter === 'ps5' || venueFilter === 'pc' || venueFilter === 'vr') &&
                  !z.categories.includes(venueFilter)
                ) {
                  return false;
                }
                if (venueQuery.trim()) {
                  const q = venueQuery.toLowerCase();
                  return (
                    z.name.toLowerCase().includes(q) ||
                    z.city.toLowerCase().includes(q) ||
                    z.tagline.toLowerCase().includes(q)
                  );
                }
                return true;
              })
              .map((zone) => (
                <SpotlightSurface
                  key={zone.id}
                  className="rounded-3xl border border-white/[0.08] bg-white/[0.02]"
                  glowColor={`${zone.primaryColor}25`}
                >
                  <Link
                    href={`/z/${zone.slug}`}
                    className="group flex h-full flex-col justify-between p-6"
                  >
                    <div>
                      {/* Top Color Accent & Price */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: zone.primaryColor }}
                          />
                          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#8e8e98]">
                            {zone.city}
                          </span>
                        </div>
                        <span className="rounded-full border border-white/10 bg-[#050507] px-3 py-1 text-[11px] font-semibold text-[#f5f5f7] tabular-nums">
                          From ₹{zone.startingPriceInr}/hr
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-semibold tracking-tight text-[#f5f5f7] group-hover:text-cyan-300 transition">
                        {zone.name}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#8e8e98] line-clamp-2">
                        {zone.tagline}
                      </p>

                      {/* Hardware & Facilities Tags */}
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {zone.categories.map((cat) => (
                          <span
                            key={cat}
                            className="rounded-full border border-[#5e6ad2]/30 bg-[#5e6ad2]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#a5b4fc]"
                          >
                            {cat}
                          </span>
                        ))}
                        {zone.partnershipEnabled && (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                            50% PASS
                          </span>
                        )}
                      </div>

                      <div className="mt-4 space-y-1.5 text-[11px] text-[#8e8e98]">
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5e6ad2]" />
                          <span className="truncate">{zone.address}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#5e6ad2]" />
                          <span>{zone.openTime} – {zone.closeTime}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs tabular-nums">
                      <span className="text-[#8e8e98]">
                        {zone.stationCount} stations &middot; {zone.gameCount} games
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#f5f5f7] group-hover:translate-x-0.5 transition-transform">
                        Open Catalog <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </SpotlightSurface>
              ))}
          </div>
        </div>
      </section>

      {/* 7. SUBSCRIPTION PLANS — INTERACTIVE TIER SWITCHER */}
      <section id="pricing" className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
                <span>SaaS Packages</span>
                <Link href="/pricing" className="normal-case tracking-normal text-[#a5b4fc] hover:text-[#f5f5f7] transition">
                  View more &rarr;
                </Link>
              </div>
              <h2 className="text-3xl font-semibold tracking-tight text-[#f5f5f7]">
                Configurable plans for owners.
              </h2>
              {!billingEnabled && (
                <p className="text-xs text-amber-300">
                  Live subscription charging is disabled until commercial terms are finalized.
                </p>
              )}
              <div className="inline-flex rounded-full border border-white/10 bg-white/[0.02] p-1">
                {(['standard', 'premium'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setSelectedPlanCode(code)}
                    className={`rounded-full px-5 py-2 text-xs font-semibold capitalize transition ${
                      selectedPlanCode === code ? 'bg-[#f5f5f7] text-[#050507]' : 'text-[#8e8e98]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {activePlan && (
              <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-white/[0.02] p-8 space-y-6">
                <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-5">
                  <h3 className="text-2xl font-semibold">{activePlan.name}</h3>
                  <div className="text-3xl font-semibold tabular-nums">
                    ₹{activePlan.priceInr}
                    <span className="text-xs font-normal text-[#8e8e98]"> / {activePlan.billingInterval}</span>
                  </div>
                </div>
                <ul className="grid gap-2.5 sm:grid-cols-2 text-xs text-[#8e8e98]">
                  {activePlan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]"
                >
                  Full Pricing &amp; Membership Details <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-4xl px-6 py-24">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">FAQ</div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#f5f5f7]">
                Common questions
              </h2>
            </div>
            <Link href="/faq" className="text-xs font-medium text-[#a5b4fc] hover:text-[#f5f5f7] transition">
              View more &rarr;
            </Link>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-6 py-28 text-center">
          <h2 className="mx-auto max-w-3xl text-3xl font-semibold tracking-[-0.03em] text-[#f5f5f7] sm:text-5xl">
            YOUR GAMING BUSINESS. ONE POWERFUL PLATFORM.
          </h2>
          <div className="mt-9 flex justify-center">
            <MagneticButton href="/login" variant="primary">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
