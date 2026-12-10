import { Footer } from '@/components/marketing/Footer';

export default function PrivacyPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-4xl px-6 py-20 space-y-5">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">Legal</div>
        <h1 className="text-4xl font-semibold tracking-tight">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-[#8e8e98]">
          GameZone isolates all tenant data per gaming-zone branch. Customer phone numbers, booking
          records, and payment references are never shared across competing branches. QR boarding
          passes use opaque verification tokens and do not embed payment credentials.
        </p>
      </section>
      <Footer />
    </div>
  );
}
