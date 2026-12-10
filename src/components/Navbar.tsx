'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Crown, LogOut, Menu, Shield, User, X } from 'lucide-react';

interface NavUser {
  id: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'customer';
}

export function Navbar() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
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
        <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.14em] text-[#f5f5f7]">
          <span className="h-2 w-2 rounded-full bg-[#5e6ad2]" />
          GAMEZONE
        </Link>

        <nav className="hidden items-center gap-6 text-xs font-medium text-[#8e8e98] lg:flex">
          <Link href="/" className="hover:text-[#f5f5f7] transition-colors">Home</Link>
          <Link href="/features" className="hover:text-[#f5f5f7] transition-colors">Features</Link>
          <Link href="/solutions" className="hover:text-[#f5f5f7] transition-colors">Solutions</Link>
          <Link href="/pricing" className="hover:text-[#f5f5f7] transition-colors">Pricing</Link>
          <Link href="/about" className="hover:text-[#f5f5f7] transition-colors">About</Link>
          <Link href="/contact" className="hover:text-[#f5f5f7] transition-colors">Contact</Link>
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
              ['/features', 'Features'],
              ['/solutions', 'Solutions'],
              ['/pricing', 'Pricing'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
              ['/faq', 'FAQ'],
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
