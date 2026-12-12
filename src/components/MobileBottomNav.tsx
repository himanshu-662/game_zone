'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarCheck, Flame, Gamepad2, Home, User } from 'lucide-react';

interface NavUser {
  role: 'super_admin' | 'admin' | 'customer';
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<NavUser | null>(null);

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

  const accountHref =
    user?.role === 'super_admin'
      ? '/super-admin'
      : user?.role === 'admin'
        ? '/admin'
        : user
          ? '/account'
          : '/login';

  const accountLabel =
    user?.role === 'super_admin'
      ? 'Owner'
      : user?.role === 'admin'
        ? 'Desk'
        : user
          ? 'Account'
          : 'Sign In';

  const items = [
    { href: '/', label: 'Home', icon: Home, active: pathname === '/' },
    { href: '/trending', label: 'Trending', icon: Flame, active: pathname === '/trending' },
    {
      href: '/venues',
      label: 'Book',
      icon: CalendarCheck,
      active: pathname === '/venues' || pathname.includes('/booking'),
      primary: true,
    },
    {
      href: '/categories',
      label: 'Categories',
      icon: Gamepad2,
      active: pathname === '/categories' || (pathname.startsWith('/z/') && !pathname.includes('/booking')),
    },
    {
      href: accountHref,
      label: accountLabel,
      icon: User,
      active:
        pathname.startsWith('/account') ||
        pathname.startsWith('/admin') ||
        pathname.startsWith('/super-admin') ||
        pathname === '/login',
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-white/[0.1] bg-[#050507]/92 backdrop-blur-2xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.primary) {
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold text-[#f5f5f7]"
              >
                <span className="inline-flex h-9 w-11 items-center justify-center rounded-2xl bg-[#5e6ad2] text-white shadow-[0_4px_16px_rgba(94,106,210,0.45)]">
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[10px] font-medium transition ${
                item.active ? 'text-[#f5f5f7]' : 'text-[#8e8e98] hover:text-[#f5f5f7]'
              }`}
            >
              <Icon className={`h-4 w-4 ${item.active ? 'text-[#5e6ad2]' : ''}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
