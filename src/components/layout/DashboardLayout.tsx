'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';

export interface SidebarNavItem {
  href: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
}

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  roleLabel: string;
  navItems: SidebarNavItem[];
  actions?: ReactNode;
  children: ReactNode;
}

export function DashboardLayout({
  title,
  subtitle,
  roleLabel,
  navItems,
  actions,
  children,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem = navItems.find((item) => pathname === item.href) ?? navItems[0];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#050507] text-[#f5f5f7] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-white/[0.06] bg-[#07070b] transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-4">
          {!collapsed && (
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8e8e98]">
              {roleLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-[#8e8e98] hover:bg-white/[0.05] hover:text-[#f5f5f7] transition"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-[#5e6ad2]/20 text-[#f5f5f7] border border-[#5e6ad2]/40'
                    : 'text-[#8e8e98] hover:bg-white/[0.04] hover:text-[#f5f5f7] border border-transparent'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.badge !== undefined && (
                  <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold text-[#f5f5f7] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col border-r border-white/10 bg-[#07070b] p-4">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8e8e98]">
                {roleLabel}
              </span>
              <button onClick={() => setMobileOpen(false)} className="text-[#8e8e98] hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium ${
                      isActive
                        ? 'bg-[#5e6ad2]/20 text-[#f5f5f7] border border-[#5e6ad2]/40'
                        : 'text-[#8e8e98] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <div className="border-b border-white/[0.06] px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-[#8e8e98]">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="md:hidden rounded-lg border border-white/10 p-2 text-[#f5f5f7]"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <span>{roleLabel}</span>
                {activeItem && (
                  <>
                    <ChevronRight className="h-3 w-3" />
                    <span className="text-[#f5f5f7]">{activeItem.label}</span>
                  </>
                )}
              </div>
              <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-[#f5f5f7]">{title}</h1>
              {subtitle && <p className="mt-0.5 text-xs text-[#8e8e98]">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>

          {/* Mobile Quick-Tab Pill Strip */}
          <nav
            aria-label="Dashboard quick sections"
            className="mt-3 flex gap-1.5 overflow-x-auto pb-1 md:hidden"
          >
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-[#5e6ad2] text-white'
                      : 'border border-white/10 bg-[#07070b] text-[#8e8e98]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 sm:p-6 max-w-7xl">{children}</div>
      </div>
    </div>
  );
}
