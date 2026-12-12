import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Footer } from '@/components/marketing/Footer';

const STEPS = [
  { num: '01', title: 'Choose gaming zone', detail: 'Open any branch storefront under /z/[slug] or /venues with live operating hours and pricing.' },
  { num: '02', title: 'Select station', detail: 'Pick an available PS5, RTX PC, or VR bay — maintenance rigs are locked automatically.' },
  { num: '03', title: 'Choose date & time', detail: 'Server validates the entire duration interval against active holds, bookings, and closing hours.' },
  { num: '04', title: 'Confirm booking', detail: '5-minute temporary hold locks your rig while UPI, PhonePe, or Google Pay payment verifies.' },
  { num: '05', title: 'Scan QR pass', detail: 'Present your digital boarding pass at the desk; Branch Admin scans to verify arrival.' },
  { num: '06', title: 'Start & extend gaming', detail: 'Live session countdown runs in sync on your phone and the reception desk, with +1h extensions if free.' },
];

export default function HowItWorksPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-12">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#8e8e98] hover:text-[#f5f5f7]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            Booking &amp; Session Flow
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Six steps from discovery to live session countdown.
          </h1>
          <p className="max-w-2xl text-sm text-[#8e8e98]">
            Every step is enforced server-side to eliminate double-bookings, abandoned checkout locks, and unverified payments.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.num} className="rounded-3xl border border-white/[0.08] bg-[#09090f] p-6 space-y-3">
              <div className="font-mono text-xs font-semibold text-[#5e6ad2]">STEP {step.num}</div>
              <h2 className="text-lg font-semibold text-[#f5f5f7]">{step.title}</h2>
              <p className="text-xs leading-relaxed text-[#8e8e98]">{step.detail}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/venues"
            className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-6 py-3 text-xs font-semibold text-[#050507] hover:bg-white"
          >
            Try Live Booking <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/features"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-xs font-medium text-[#f5f5f7] hover:bg-white/[0.04]"
          >
            Inspect Technical Features
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
