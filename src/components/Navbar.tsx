'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronDown, Crown, LogOut, Menu, Shield, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface NavUser {
  id: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'customer';
}

export function Navbar() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (active) setUser(d.user ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#050507]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center hover:opacity-90 transition-opacity">
          <BrandLogo size={24} />
        </Link>

        <nav className="hidden items-center gap-6 text-xs font-medium text-[#8e8e98] lg:flex">
          <Link href="/" className="hover:text-[#f5f5f7] transition-colors">Home</Link>
          <div
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              onClick={() => setMegaOpen((o) => !o)}
              className="inline-flex items-center gap-1 py-2 hover:text-[#f5f5f7] transition-colors"
              aria-expanded={megaOpen}
            >
              <span>Explore</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180 text-[#f5f5f7]' : ''}`} />
            </button>

            {megaOpen && (
              <div className="absolute left-1/2 top-full z-50 w-[640px] -translate-x-1/2 pt-2">
                <div className="grid grid-cols-3 gap-6 rounded-3xl border border-white/[0.1] bg-[#07070b]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
                  <div className="space-y-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5e6ad2]">
                      Arenas &amp; Games
                    </div>
                    <div className="flex flex-col gap-2 text-xs">
                      <Link href="/trending" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Trending &amp; Drops</div>
                        <div className="text-[11px] text-[#8e8e98]">Hot games &amp; tournaments</div>
                      </Link>
                      <Link href="/venues" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Active Venues</div>
                        <div className="text-[11px] text-[#8e8e98]">Browse live gaming zones</div>
                      </Link>
                      <Link href="/categories" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Categories</div>
                        <div className="text-[11px] text-[#8e8e98]">PS5, RTX PC &amp; VR rigs</div>
                      </Link>
                      <Link href="/how-it-works" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">How It Works</div>
                        <div className="text-[11px] text-[#8e8e98]">6-step booking &amp; QR flow</div>
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5e6ad2]">
                      Platform SaaS
                    </div>
                    <div className="flex flex-col gap-2 text-xs">
                      <Link href="/platform" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Floor OS</div>
                        <div className="text-[11px] text-[#8e8e98]">Live multi-role sync</div>
                      </Link>
                      <Link href="/features" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Features</div>
                        <div className="text-[11px] text-[#8e8e98]">Holds, UPI, QR &amp; RBAC</div>
                      </Link>
                      <Link href="/solutions" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Solutions</div>
                        <div className="text-[11px] text-[#8e8e98]">For cafés &amp; esports arenas</div>
                      </Link>
                      <Link href="/pricing" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Pricing</div>
                        <div className="text-[11px] text-[#8e8e98]">Standard, Premium &amp; Passes</div>
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5e6ad2]">
                      Portals &amp; Help
                    </div>
                    <div className="flex flex-col gap-2 text-xs">
                      <Link href="/account" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Customer Account</div>
                        <div className="text-[11px] text-[#8e8e98]">QR passes &amp; bookings</div>
                      </Link>
                      <Link href="/admin" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Admin Desk</div>
                        <div className="text-[11px] text-[#8e8e98]">Check-in &amp; floor ops</div>
                      </Link>
                      <Link href="/faq" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">FAQ</div>
                        <div className="text-[11px] text-[#8e8e98]">Common questions</div>
                      </Link>
                      <Link href="/contact" onClick={() => setMegaOpen(false)} className="rounded-xl p-2 hover:bg-white/[0.04] transition">
                        <div className="font-medium text-[#f5f5f7]">Contact</div>
                        <div className="text-[11px] text-[#8e8e98]">Onboarding &amp; support</div>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <Link href="/trending" className="hover:text-[#f5f5f7] transition-colors">Trending</Link>
          <Link href="/venues" className="hover:text-[#f5f5f7] transition-colors">Venues</Link>
          <Link href="/features" className="hover:text-[#f5f5f7] transition-colors">Features</Link>
          <Link href="/pricing" className="hover:text-[#f5f5f7] transition-colors">Pricing</Link>
        </nav>

        <div className="flex items-center gap-2.5 text-xs">
          {user?.role === 'super_admin' && (
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3.5 py-1.5 font-medium text-amber-300 hover:bg-amber-500/20 transition"
            >
              <Crown className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Super Admin</span>
            </Link>
          )}

          {(user?.role === 'admin' || user?.role === 'super_admin') && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3.5 py-1.5 font-medium text-indigo-300 hover:bg-indigo-500/20 transition"
            >
              <Shield className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin Desk</span>
            </Link>
          )}

          {user && (
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 font-medium text-[#f5f5f7] hover:bg-white/[0.08] transition"
            >
              <User className="h-3.5 w-3.5 text-[#8e8e98]" />
              <span className="hidden sm:inline">{user.fullName.split(' ')[0]}</span>
            </Link>
          )}

          {user ? (
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[#8e8e98] hover:border-rose-500/40 hover:text-rose-300 transition"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507] hover:bg-white transition"
            >
              Get Started
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden rounded-full border border-white/10 p-2 text-[#f5f5f7]"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#07070b] px-4 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-sm text-[#c7c7d1]">
            {[
              ['/', 'Home'],
              ['/trending', 'Trending & Drops'],
              ['/venues', 'Active Venues'],
              ['/categories', 'Categories'],
              ['/platform', 'Floor OS'],
              ['/how-it-works', 'How It Works'],
              ['/features', 'Features'],
              ['/pricing', 'Pricing'],
              ['/faq', 'FAQ'],
              ['/contact', 'Contact'],
              ...(user ? [['/account', 'My Account']] : [['/login', 'Sign In']]),
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-2xl border border-white/[0.08] bg-[#050507] px-3.5 py-2 text-xs font-medium text-[#f5f5f7] active:scale-[0.98]"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
