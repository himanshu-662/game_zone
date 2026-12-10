import { Footer } from '@/components/marketing/Footer';

export default function AboutPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-4xl px-6 py-20 space-y-6">
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">About</div>
        <h1 className="text-4xl font-semibold tracking-tight">
          Built to modernize physical gaming venues.
        </h1>
        <p className="text-base leading-relaxed text-[#8e8e98]">
          GameZone (GameSlot) replaces paper logs, WhatsApp threads, and manual UPI screenshots with
          a single multi-tenant platform. Players get instant availability, 5-minute checkout holds,
          and scannable QR boarding passes; branch teams get live station telemetry and granular
          permission controls.
        </p>
      </section>
      <Footer />
    </div>
  );
}
