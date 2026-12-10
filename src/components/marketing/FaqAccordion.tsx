'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'How does the 5-minute booking hold work?',
    a: 'When you select a station and proceed to checkout, the server locks that exact time interval for 5 minutes while UPI, PhonePe, or Google Pay clears. If payment is not completed in time, the hold expires automatically and the station becomes available again.',
  },
  {
    q: 'Can I extend a gaming session while playing?',
    a: 'Yes. Both customers and branch admins can request a session extension. The server checks whether the immediately following time slot is free before extending and recalculates the charge.',
  },
  {
    q: 'How do Branch Admin accounts get created?',
    a: 'Branch Admins cannot register publicly. Only the privately provisioned Super Admin can send an invitation token with specific branch and permission assignments.',
  },
  {
    q: 'How are partnership membership discounts verified?',
    a: 'Membership status, expiry date, eligible station types, and remaining usage limits are verified strictly on the server during checkout—never on the client.',
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-white/[0.08] rounded-3xl border border-white/[0.08] bg-white/[0.02]">
      {FAQ_ITEMS.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div key={item.q} className="p-6">
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left"
            >
              <span className="text-sm font-semibold text-[#f5f5f7] sm:text-base">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#8e8e98] transition-transform ${
                  open ? 'rotate-180 text-[#f5f5f7]' : ''
                }`}
              />
            </button>
            {open && <p className="mt-3 text-sm leading-relaxed text-[#8e8e98]">{item.a}</p>}
          </div>
        );
      })}
    </div>
  );
}
