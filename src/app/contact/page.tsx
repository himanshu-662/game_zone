'use client';

import { useState } from 'react';
import { Footer } from '@/components/marketing/Footer';

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-3xl px-6 py-20 space-y-8">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">Contact</div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Get in touch</h1>
          <p className="mt-2 text-sm text-[#8e8e98]">
            Onboard a new gaming-zone branch or request Super Admin provisioning details.
          </p>
        </div>

        {sent ? (
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-sm text-emerald-300">
            Message received. Our onboarding team will respond shortly.
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8 space-y-4"
          >
            <input
              required
              placeholder="Your Name"
              className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-3 text-sm text-[#f5f5f7]"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-3 text-sm text-[#f5f5f7]"
            />
            <input
              placeholder="Gaming Zone Name & City"
              className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-3 text-sm text-[#f5f5f7]"
            />
            <textarea
              required
              rows={4}
              placeholder="Tell us about your stations (PS5, PC, VR) and requirements..."
              className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-3 text-sm text-[#f5f5f7]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#f5f5f7] px-7 py-3 text-xs font-semibold text-[#050507] hover:bg-white transition"
            >
              Send Inquiry
            </button>
          </form>
        )}
      </section>
      <Footer />
    </div>
  );
}
