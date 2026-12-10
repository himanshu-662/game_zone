'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Laptop, ShieldCheck, Trash2 } from 'lucide-react';
import { AccountShell } from '@/components/customer/AccountShell';

export default function AccountSecurityPage() {
  const [devices, setDevices] = useState<string[]>([]);
  const [role, setRole] = useState('customer');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadSecurity() {
    const res = await fetch('/api/auth/change-password');
    if (res.ok) {
      const d = await res.json();
      setDevices(d.knownDevices ?? []);
      setRole(d.role ?? 'customer');
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { void loadSecurity(); }, 0);
    return () => clearTimeout(t);
  }, []);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } else {
      setErr(d.error || 'Could not update password.');
    }
  }

  async function revokeDevice(deviceId: string) {
    const res = await fetch('/api/auth/change-password', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId }),
    });
    if (res.ok) {
      const d = await res.json();
      setDevices(d.knownDevices ?? []);
      setMsg(`Revoked trusted device ${deviceId}.`);
    }
  }

  return (
    <AccountShell title="Security" subtitle={`Role: ${role.toUpperCase()} · Password & trusted device controls.`}>
      <div className="grid gap-8 md:grid-cols-2">
        <form onSubmit={changePassword} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-7 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f5f7]">
            <KeyRound className="h-4 w-4 text-[#5e6ad2]" />
            Change Password
          </div>
          {msg && <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">{msg}</div>}
          {err && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">{err}</div>}
          <input
            type="password"
            required
            minLength={6}
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New Password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]"
          />
          <button type="submit" className="rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]">
            Update Password
          </button>
        </form>

        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-7 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f5f5f7]">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Trusted Devices ({devices.length})
          </div>
          <p className="text-xs text-[#8e8e98]">
            Unrecognized devices trigger a 6-digit verification challenge on login.
          </p>
          <div className="space-y-2.5">
            {devices.length === 0 ? (
              <div className="text-xs text-[#8e8e98]">No trusted devices recorded yet.</div>
            ) : (
              devices.map((dev) => (
                <div key={dev} className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#050507] px-4 py-3 text-xs">
                  <span className="flex items-center gap-2 font-mono text-[#f5f5f7]">
                    <Laptop className="h-3.5 w-3.5 text-[#5e6ad2]" />
                    {dev}
                  </span>
                  <button
                    type="button"
                    onClick={() => revokeDevice(dev)}
                    className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Revoke
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AccountShell>
  );
}
