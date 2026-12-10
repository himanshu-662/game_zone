'use client';

import { useEffect, useState } from 'react';
import { AccountShell } from '@/components/customer/AccountShell';

interface ComplaintRow {
  id: string;
  subject: string;
  description: string;
  status: string;
  resolutionNotes: string;
}

export default function AccountSupportPage() {
  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [zones, setZones] = useState<Array<{ id: string; name: string }>>([]);
  const [zoneId, setZoneId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    const res = await fetch('/api/account');
    if (res.ok) {
      const d = await res.json();
      setComplaints(d.complaints ?? []);
      setZones(d.zones ?? []);
      if (d.zones?.length && !zoneId) setZoneId(d.zones[0].id);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zoneId, subject, description }),
    });
    if (res.ok) {
      setSubject('');
      setDescription('');
      setMsg('Ticket submitted.');
      await load();
    }
  }

  return (
    <AccountShell title="Support & Complaints" subtitle="Submit a complaint or track branch admin responses.">
      <div className="grid gap-8 md:grid-cols-2">
        <form onSubmit={submit} className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4 h-fit">
          {msg && <div className="text-xs text-emerald-300">{msg}</div>}
          <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]">
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
          </select>
          <input required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]" />
          <textarea required rows={4} placeholder="Describe the issue..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7]" />
          <button type="submit" className="rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]">Submit Ticket</button>
        </form>

        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-xs space-y-1.5">
              <div className="flex justify-between font-semibold text-[#f5f5f7]">
                <span>{c.subject}</span>
                <span className="uppercase text-amber-300">{c.status}</span>
              </div>
              <p className="text-[#8e8e98]">{c.description}</p>
              {c.resolutionNotes && <p className="text-emerald-400">Response: {c.resolutionNotes}</p>}
            </div>
          ))}
        </div>
      </div>
    </AccountShell>
  );
}
