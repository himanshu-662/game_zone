'use client';

import { useEffect, useState } from 'react';
import { AccountShell } from '@/components/customer/AccountShell';

export default function AccountProfilePage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setFullName(d.user.fullName);
          setEmail(d.user.email);
          setPhone(d.user.phone || '');
        }
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, phone }),
    });
    setMsg(res.ok ? 'Profile updated.' : 'Failed to update profile.');
  }

  return (
    <AccountShell title="Profile" subtitle="Manage your customer contact details.">
      <form onSubmit={save} className="max-w-lg rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 space-y-4">
        {msg && <div className="text-xs text-emerald-300">{msg}</div>}
        <div>
          <label className="mb-1 block text-xs text-[#8e8e98]">Email</label>
          <input disabled value={email} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#8e8e98]" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[#8e8e98]">Full Name</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[#8e8e98]">Phone</label>
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]" />
        </div>
        <button type="submit" className="rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]">Save Profile</button>
      </form>
    </AccountShell>
  );
}
