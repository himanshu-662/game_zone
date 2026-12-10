import { Footer } from '@/components/marketing/Footer';

export default function TermsPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-4xl px-6 py-20 space-y-5">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">Legal</div>
        <h1 className="text-4xl font-semibold tracking-tight">Terms of Service</h1>
        <p className="text-sm leading-relaxed text-[#8e8e98]">
          Temporary booking holds expire automatically after the configured hold window if payment
          is not verified. Cancellations and refunds are governed by the platform&apos;s cutoff and
          refund percentage policies configured by Super Admin.
        </p>
      </section>
      <Footer />
    </div>
  );
}
