'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CreditCard,
  Crown,
  Database,
  Download,
  FileText,
  LayoutDashboard,
  RotateCcw,
  Settings,
  Shield,
  ShieldAlert,
  Ticket,
  Users,
} from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import {
  ALL_ADMIN_PERMISSIONS,
  type AdminInvitation,
  type AdminPermission,
  type AuditLog,
  type BillingInterval,
  type PlatformSettings,
  type RefundRequest,
  type SubscriptionPlan,
} from '@/lib/types';

export type SuperAdminSection =
  | 'overview'
  | 'branches'
  | 'branch-detail'
  | 'admins'
  | 'invitations'
  | 'permissions'
  | 'subscriptions'
  | 'plans'
  | 'memberships'
  | 'payments'
  | 'refunds'
  | 'analytics'
  | 'reports'
  | 'audit-logs'
  | 'system'
  | 'maintenance'
  | 'backup'
  | 'settings';

const SUPER_NAV: SidebarNavItem[] = [
  { href: '/super-admin/overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/super-admin/branches', label: 'Branches', icon: <Building2 className="h-4 w-4" /> },
  { href: '/super-admin/admins', label: 'Admins', icon: <Users className="h-4 w-4" /> },
  { href: '/super-admin/invitations', label: 'Invitations', icon: <Ticket className="h-4 w-4" /> },
  { href: '/super-admin/permissions', label: 'Permissions', icon: <Shield className="h-4 w-4" /> },
  { href: '/super-admin/plans', label: 'Plans', icon: <Crown className="h-4 w-4" /> },
  { href: '/super-admin/subscriptions', label: 'Subscriptions', icon: <CreditCard className="h-4 w-4" /> },
  { href: '/super-admin/memberships', label: 'Memberships', icon: <Crown className="h-4 w-4" /> },
  { href: '/super-admin/payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
  { href: '/super-admin/refunds', label: 'Refunds', icon: <RotateCcw className="h-4 w-4" /> },
  { href: '/super-admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { href: '/super-admin/reports', label: 'Reports', icon: <FileText className="h-4 w-4" /> },
  { href: '/super-admin/audit-logs', label: 'Audit Logs', icon: <FileText className="h-4 w-4" /> },
  { href: '/super-admin/maintenance', label: 'Maintenance', icon: <AlertTriangle className="h-4 w-4" /> },
  { href: '/super-admin/backup', label: 'Backup', icon: <Database className="h-4 w-4" /> },
  { href: '/super-admin/system', label: 'System', icon: <Settings className="h-4 w-4" /> },
  { href: '/super-admin/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

interface AdminRow {
  id: string;
  email: string;
  fullName: string;
  permissions: AdminPermission[];
  assignedZoneId: string | null;
  isSuspended: boolean;
}

interface CustomerRow {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  isSuspended: boolean;
}

interface ZoneRow {
  id: string;
  name: string;
  slug: string;
  city: string;
  openTime: string;
  closeTime: string;
  planCode: 'standard' | 'premium';
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  bookingCount?: number;
  revenueInr?: number;
}

export function SuperAdminSectionView({
  section,
  branchId,
}: {
  section: SuperAdminSection;
  branchId?: string;
}) {
  const [zones, setZones] = useState<ZoneRow[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    email: '',
    fullName: '',
    zoneId: '',
    permissions: ['manage_bookings', 'verify_qr', 'manage_sessions'] as AdminPermission[],
  });
  const [branchForm, setBranchForm] = useState({
    name: '',
    slug: '',
    city: '',
    address: '',
    openTime: '10:00',
    closeTime: '23:00',
    planCode: 'standard' as 'standard' | 'premium',
  });
  const [hoursForm, setHoursForm] = useState({ openTime: '', closeTime: '' });

  async function loadAll() {
    const [ovRes, admRes, refRes, sysRes] = await Promise.all([
      fetch('/api/admin/overview'),
      fetch('/api/super-admin/admins'),
      fetch('/api/super-admin/refunds'),
      fetch('/api/super-admin/system'),
    ]);
    if (ovRes.status === 401 || ovRes.status === 403) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    if (ovRes.ok) {
      setForbidden(false);
      const ov = await ovRes.json();
      setZones(ov.zones ?? []);
      setPlans(ov.subscriptionPlans ?? []);
      setSummary(ov.summary ?? {});
      if (ov.zones?.length && !inviteForm.zoneId) {
        setInviteForm((p) => ({ ...p, zoneId: ov.zones[0].id }));
      }
      if (branchId && ov.zones?.length) {
        const match = (ov.zones as ZoneRow[]).find((z) => z.id === branchId);
        if (match) {
          setHoursForm((prev) =>
            prev.openTime || prev.closeTime ? prev : { openTime: match.openTime, closeTime: match.closeTime }
          );
        }
      }
    }
    if (admRes.ok) {
      const adm = await admRes.json();
      setAdmins(adm.admins ?? []);
      setCustomers(adm.customers ?? []);
      setInvitations(adm.invitations ?? []);
    }
    if (refRes.ok) {
      const ref = await refRes.json();
      setRefunds(ref.refundRequests ?? []);
    }
    if (sysRes.ok) {
      const sys = await sysRes.json();
      setAuditLogs(sys.auditLogs ?? []);
      setSettings(sys.platformSettings ?? null);
    }
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadAll(); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateZone(id: string, patch: { status?: string; planCode?: 'standard' | 'premium' }) {
    const res = await fetch(`/api/admin/zones/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setToast('Branch updated.');
      await loadAll();
    }
  }

  async function inviteAdmin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/super-admin/admins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inviteForm),
    });
    const d = await res.json();
    if (res.ok) {
      setToast(`Invitation token: ${d.invitation.token}`);
      setInviteForm({ ...inviteForm, email: '', fullName: '' });
      await loadAll();
    }
  }

  async function revokeInvite(invitationId: string) {
    await fetch('/api/super-admin/admins', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invitationId, revokeInvitation: true }),
    });
    setToast('Invitation revoked.');
    await loadAll();
  }

  async function togglePermission(admin: AdminRow, perm: AdminPermission) {
    const next = admin.permissions.includes(perm)
      ? admin.permissions.filter((p) => p !== perm)
      : [...admin.permissions, perm];
    await fetch('/api/super-admin/admins', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: admin.id, permissions: next }),
    });
    setToast(`Updated ${admin.fullName} permissions.`);
    await loadAll();
  }

  async function toggleUserSuspended(userId: string, isSuspended: boolean, label: string) {
    const res = await fetch('/api/super-admin/admins', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, isSuspended }),
    });
    const d = await res.json();
    setToast(res.ok ? `${label} ${isSuspended ? 'suspended' : 'reactivated'}.` : d.error || 'Failed.');
    await loadAll();
  }

  async function createBranch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/super-admin/branches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(branchForm),
    });
    const d = await res.json();
    if (res.ok) {
      setToast(`Branch "${d.zone.name}" created.`);
      setBranchForm({ name: '', slug: '', city: '', address: '', openTime: '10:00', closeTime: '23:00', planCode: 'standard' });
      await loadAll();
    } else {
      setToast(d.error || 'Failed to create branch.');
    }
  }

  async function saveBranchHours(e: React.FormEvent, zoneId: string) {
    e.preventDefault();
    const res = await fetch('/api/super-admin/branches', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zoneId, openTime: hoursForm.openTime, closeTime: hoursForm.closeTime }),
    });
    const d = await res.json();
    setToast(res.ok ? 'Branch operating hours updated.' : d.error || 'Failed to update hours.');
    await loadAll();
  }

  async function reviewRefund(refundId: string, status: 'approved' | 'rejected') {
    await fetch('/api/super-admin/refunds', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refundId, status }),
    });
    setToast(`Refund ${status}.`);
    await loadAll();
  }

  async function saveSystem(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    await fetch('/api/super-admin/system', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        holdTtlMinutes: Number(settings.holdTtlMinutes),
        maxAdvanceDays: Number(settings.maxAdvanceDays),
        cancellationCutoffHours: Number(settings.cancellationCutoffHours),
        refundPctBeforeCutoff: Number(settings.refundPctBeforeCutoff),
        maxPlayersPerStation: Number(settings.maxPlayersPerStation),
        multiplayerSurchargePct: Number(settings.multiplayerSurchargePct),
        emergencyMaintenanceMode: settings.emergencyMaintenanceMode,
        maintenanceMessage: settings.maintenanceMessage,
      }),
    });
    await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        billingEnabled: settings.billingEnabled,
        partnershipFeeInr: Number(settings.partnershipFeeInr),
        partnershipDiscountPct: Number(settings.partnershipDiscountPct),
        partnershipPayerModel: settings.partnershipPayerModel,
        plans: plans.map((p) => ({
          code: p.code,
          priceInr: Number(p.priceInr),
          billingInterval: p.billingInterval,
        })),
      }),
    });
    setToast('System settings saved.');
    await loadAll();
  }

  if (loading) {
    return (
      <DashboardLayout title="Super Admin" roleLabel="Super Admin" navItems={SUPER_NAV}>
        <div className="text-sm text-[#8e8e98]">Loading platform control center...</div>
      </DashboardLayout>
    );
  }

  if (forbidden) {
    return (
      <DashboardLayout title="Super Admin" roleLabel="Super Admin" navItems={SUPER_NAV}>
        <div className="rounded-3xl border border-rose-500/20 bg-rose-500/[0.04] p-8 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" /> 403 Super Admin Access Required
          </div>
          <h2 className="mt-4 text-xl font-semibold text-[#f5f5f7]">Platform Owner privileges required</h2>
          <p className="mt-2 text-sm text-[#8e8e98]">
            This control center is restricted to Super Admin accounts. Sign in with a provisioned Super Admin credential to manage branches, admins, and platform policies.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  const detailZone = branchId ? zones.find((z) => z.id === branchId) : null;

  return (
    <DashboardLayout
      title="Platform Control Center"
      subtitle="Multi-tenant governance, admin permissions, packages, refunds, and security."
      roleLabel="Super Admin"
      navItems={SUPER_NAV}
      actions={
        <div className="flex items-center gap-2">
          {toast && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs text-emerald-300">
              {toast}
            </span>
          )}
          <a
            href="/api/super-admin/system?export=backup"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs font-medium text-[#f5f5f7]"
          >
            <Download className="h-3.5 w-3.5 text-[#5e6ad2]" /> Backup
          </a>
        </div>
      }
    >
      {/* OVERVIEW / ANALYTICS / REPORTS */}
      {(section === 'overview' || section === 'analytics' || section === 'reports') && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            ['Total Branches', summary.totalZones ?? 0],
            ['Approved', summary.approvedZones ?? 0],
            ['Total Users', summary.totalUsers ?? 0],
            ['Total Bookings', summary.totalBookings ?? 0],
            ['Pending Refunds', refunds.filter((r) => r.status === 'pending').length],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5">
              <div className="text-[11px] uppercase tracking-wider text-[#8e8e98]">{label}</div>
              <div className="mt-1 text-3xl font-semibold tabular-nums">{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* BRANCHES */}
      {(section === 'branches' || section === 'overview') && (
        <div className="mt-6 space-y-6">
          {section === 'branches' && (
            <form onSubmit={createBranch} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
              <h2 className="text-base font-semibold">Create New Gaming-Zone Branch</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input required placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]" />
                <input required placeholder="slug-url" value={branchForm.slug} onChange={(e) => setBranchForm({ ...branchForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs font-mono text-[#f5f5f7]" />
                <input required placeholder="City" value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]" />
                <input required placeholder="Street Address" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7] sm:col-span-2" />
                <select value={branchForm.planCode} onChange={(e) => setBranchForm({ ...branchForm, planCode: e.target.value as 'standard' | 'premium' })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]">
                  <option value="standard">Standard Plan</option>
                  <option value="premium">Premium Plan</option>
                </select>
                <input required type="time" value={branchForm.openTime} onChange={(e) => setBranchForm({ ...branchForm, openTime: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]" />
                <input required type="time" value={branchForm.closeTime} onChange={(e) => setBranchForm({ ...branchForm, closeTime: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]" />
                <button type="submit" className="rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507]">
                  Create Branch
                </button>
              </div>
            </form>
          )}
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
            <h2 className="text-base font-semibold">Gaming-Zone Branches</h2>
            <div className="space-y-2.5">
              {zones.map((z) => (
                <div key={z.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs">
                  <div>
                    <Link href={`/super-admin/branches/${z.id}`} className="text-sm font-semibold text-[#f5f5f7] hover:underline">
                      {z.name}
                    </Link>
                    <div className="text-[#8e8e98] font-mono">/z/{z.slug} &middot; {z.city} &middot; {z.openTime}–{z.closeTime}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="uppercase text-amber-300 font-semibold">{z.status}</span>
                    <select
                      value={z.planCode}
                      onChange={(e) => updateZone(z.id, { planCode: e.target.value as 'standard' | 'premium' })}
                      className="rounded-full border border-white/10 bg-[#050507] px-3 py-1 text-xs"
                    >
                      <option value="standard">Standard</option>
                      <option value="premium">Premium</option>
                    </select>
                    <button
                      onClick={() => updateZone(z.id, { status: z.status === 'approved' ? 'suspended' : 'approved' })}
                      className="rounded-full border border-white/15 px-3 py-1"
                    >
                      {z.status === 'approved' ? 'Suspend' : 'Approve'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BRANCH DETAIL */}
      {section === 'branch-detail' && (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4 text-sm">
          {detailZone ? (
            <>
              <div>
                <h2 className="text-xl font-semibold">{detailZone.name}</h2>
                <p className="mt-1 text-xs text-[#8e8e98]">Slug: /z/{detailZone.slug} &middot; City: {detailZone.city}</p>
                <p className="text-xs text-[#8e8e98]">Hours: {detailZone.openTime} – {detailZone.closeTime}</p>
                <p className="text-xs text-[#8e8e98]">Bookings: {detailZone.bookingCount ?? 0} &middot; Revenue: ₹{detailZone.revenueInr ?? 0}</p>
              </div>
              <form onSubmit={(e) => saveBranchHours(e, detailZone.id)} className="border-t border-white/[0.08] pt-4 space-y-3 max-w-md">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8e8e98]">Update Operating Hours</h3>
                <div className="grid grid-cols-2 gap-3">
                  <input required type="time" value={hoursForm.openTime || detailZone.openTime} onChange={(e) => setHoursForm({ ...hoursForm, openTime: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]" />
                  <input required type="time" value={hoursForm.closeTime || detailZone.closeTime} onChange={(e) => setHoursForm({ ...hoursForm, closeTime: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-[#f5f5f7]" />
                </div>
                <button type="submit" className="rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507]">
                  Save Operating Hours
                </button>
              </form>
            </>
          ) : (
            <p className="text-xs text-[#8e8e98]">Branch not found.</p>
          )}
        </div>
      )}

      {/* ADMINS / INVITATIONS / PERMISSIONS */}
      {(section === 'admins' || section === 'invitations' || section === 'permissions') && (
        <div className="space-y-6">
          <form onSubmit={inviteAdmin} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4 max-w-2xl">
            <h2 className="text-base font-semibold">Invite Branch Admin</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input required placeholder="Full Name" value={inviteForm.fullName} onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs" />
              <input required type="email" placeholder="Email" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs" />
              <select value={inviteForm.zoneId} onChange={(e) => setInviteForm({ ...inviteForm, zoneId: e.target.value })} className="rounded-2xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs">
                {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>
            <button type="submit" className="rounded-full bg-[#f5f5f7] px-5 py-2 text-xs font-semibold text-[#050507]">Send Invitation</button>
          </form>

          {invitations.length > 0 && (
            <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-2.5">
              <h3 className="text-sm font-semibold">Invitations</h3>
              {invitations.map((inv) => (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#050507] p-3 text-xs">
                  <span>{inv.email} &middot; <code className="text-[#a5b4fc]">{inv.token}</code></span>
                  <div className="flex items-center gap-2">
                    <span className="uppercase text-[#8e8e98]">{inv.revokedAt ? 'revoked' : inv.acceptedAt ? 'accepted' : 'pending'}</span>
                    {!inv.revokedAt && !inv.acceptedAt && (
                      <button onClick={() => revokeInvite(inv.id)} className="rounded-full border border-rose-500/30 px-3 py-1 text-rose-300">Revoke</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
            <h3 className="text-sm font-semibold">Admin Permission Matrix</h3>
            {admins.map((adm) => (
              <div key={adm.id} className="rounded-2xl border border-white/[0.08] bg-[#050507] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#f5f5f7]">
                    {adm.fullName} ({adm.email})
                    {adm.isSuspended && <span className="ml-2 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-300 uppercase">Suspended</span>}
                  </span>
                  <button
                    onClick={() => toggleUserSuspended(adm.id, !adm.isSuspended, adm.fullName)}
                    className={`rounded-full px-3 py-1 text-[11px] border ${
                      adm.isSuspended ? 'border-emerald-500/30 text-emerald-300' : 'border-rose-500/30 text-rose-300'
                    }`}
                  >
                    {adm.isSuspended ? 'Reactivate' : 'Suspend'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_ADMIN_PERMISSIONS.map((perm) => (
                    <button
                      key={perm}
                      onClick={() => togglePermission(adm, perm)}
                      className={`rounded-full px-3 py-1 text-[11px] ${
                        adm.permissions.includes(perm)
                          ? 'border border-[#5e6ad2]/50 bg-[#5e6ad2]/20 text-[#f5f5f7]'
                          : 'border border-white/[0.08] text-[#8e8e98]'
                      }`}
                    >
                      {perm}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {section === 'admins' && (
            <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
              <h3 className="text-sm font-semibold">Customer Accounts</h3>
              {customers.length === 0 ? (
                <p className="text-xs text-[#8e8e98]">No customer accounts registered yet.</p>
              ) : (
                customers.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#050507] p-3.5 text-xs">
                    <div>
                      <span className="font-semibold text-[#f5f5f7]">{c.fullName}</span>
                      <span className="ml-2 text-[#8e8e98]">{c.email}{c.phone ? ` · ${c.phone}` : ''}</span>
                      {c.isSuspended && <span className="ml-2 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-300 uppercase">Suspended</span>}
                    </div>
                    <button
                      onClick={() => toggleUserSuspended(c.id, !c.isSuspended, c.fullName)}
                      className={`rounded-full px-3 py-1 text-[11px] border ${
                        c.isSuspended ? 'border-emerald-500/30 text-emerald-300' : 'border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {c.isSuspended ? 'Reactivate' : 'Suspend'}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* REFUNDS / PAYMENTS */}
      {(section === 'refunds' || section === 'payments') && (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
          <h2 className="text-base font-semibold">Refund Approval Queue</h2>
          {refunds.length === 0 ? (
            <p className="text-xs text-[#8e8e98]">No refund requests.</p>
          ) : (
            refunds.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#050507] p-4 text-xs">
                <div><div className="font-semibold">₹{r.amountInr} — {r.reason}</div><div className="text-[#8e8e98] uppercase">{r.status}</div></div>
                {r.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => reviewRefund(r.id, 'approved')} className="rounded-full bg-emerald-500 px-3 py-1 font-semibold text-[#050507]">Approve</button>
                    <button onClick={() => reviewRefund(r.id, 'rejected')} className="rounded-full border border-rose-500/30 px-3 py-1 text-rose-300">Reject</button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* PLANS / SUBSCRIPTIONS / MEMBERSHIPS / SYSTEM / MAINTENANCE / SETTINGS */}
      {(section === 'plans' ||
        section === 'subscriptions' ||
        section === 'memberships' ||
        section === 'system' ||
        section === 'maintenance' ||
        section === 'settings') &&
        settings && (
          <form onSubmit={saveSystem} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-base font-semibold">Commercial Plans, Policies &amp; Maintenance</h2>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5">
                  <input type="checkbox" checked={settings.billingEnabled} onChange={(e) => setSettings({ ...settings, billingEnabled: e.target.checked })} />
                  billingEnabled
                </label>
                <label className="flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-rose-300">
                  <input type="checkbox" checked={settings.emergencyMaintenanceMode} onChange={(e) => setSettings({ ...settings, emergencyMaintenanceMode: e.target.checked })} />
                  Emergency Maintenance
                </label>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {plans.map((p, idx) => (
                <div key={p.code} className="rounded-2xl border border-white/[0.08] bg-[#050507] p-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2 font-semibold text-sm">{p.name} Plan</div>
                  <input type="number" value={p.priceInr} onChange={(e) => { const next = [...plans]; next[idx] = { ...p, priceInr: Number(e.target.value) }; setPlans(next); }} className="rounded-xl border border-white/10 bg-[#07070b] px-3 py-2" />
                  <select value={p.billingInterval} onChange={(e) => { const next = [...plans]; next[idx] = { ...p, billingInterval: e.target.value as BillingInterval }; setPlans(next); }} className="rounded-xl border border-white/10 bg-[#07070b] px-3 py-2">
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div><label className="block text-[#8e8e98] mb-1">Membership Fee (₹)</label><input type="number" value={settings.partnershipFeeInr} onChange={(e) => setSettings({ ...settings, partnershipFeeInr: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2" /></div>
              <div><label className="block text-[#8e8e98] mb-1">Discount (%)</label><input type="number" value={settings.partnershipDiscountPct} onChange={(e) => setSettings({ ...settings, partnershipDiscountPct: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2" /></div>
              <div><label className="block text-[#8e8e98] mb-1">Hold TTL (min)</label><input type="number" value={settings.holdTtlMinutes} onChange={(e) => setSettings({ ...settings, holdTtlMinutes: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2" /></div>
            </div>

            <button type="submit" className="rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]">Save Configuration</button>
          </form>
        )}

      {/* AUDIT LOGS / BACKUP */}
      {(section === 'audit-logs' || section === 'backup') && (
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Audit Logs &amp; Database Backup</h2>
            <a href="/api/super-admin/system?export=backup" className="rounded-full bg-[#f5f5f7] px-4 py-1.5 text-xs font-semibold text-[#050507]">
              Export JSON Backup
            </a>
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#050507] px-4 py-2.5 text-xs">
                <span><strong className="font-mono text-[#a5b4fc]">{log.action}</strong> — {log.details}</span>
                <span className="text-[#8e8e98] tabular-nums">{log.actorRole} &middot; {new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
