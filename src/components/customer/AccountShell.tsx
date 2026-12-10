'use client';

import type { ReactNode } from 'react';
import { Calendar, Crown, LayoutDashboard, MessageSquareWarning, Receipt, RotateCcw, Shield, User } from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';

const ACCOUNT_NAV: SidebarNavItem[] = [
  { href: '/account', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/account/bookings', label: 'My Bookings', icon: <Calendar className="h-4 w-4" /> },
  { href: '/account/payments', label: 'Payments', icon: <Receipt className="h-4 w-4" /> },
  { href: '/account/refunds', label: 'Refunds', icon: <RotateCcw className="h-4 w-4" /> },
  { href: '/account/membership', label: 'Membership', icon: <Crown className="h-4 w-4" /> },
  { href: '/account/support', label: 'Support & Complaints', icon: <MessageSquareWarning className="h-4 w-4" /> },
  { href: '/account/profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
  { href: '/account/security', label: 'Security', icon: <Shield className="h-4 w-4" /> },
];

export function AccountShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <DashboardLayout
      title={title}
      subtitle={subtitle}
      roleLabel="Customer Account"
      navItems={ACCOUNT_NAV}
    >
      {children}
    </DashboardLayout>
  );
}
