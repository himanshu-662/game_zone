import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { Footer } from '@/components/marketing/Footer';

export default function FaqPage() {
  return (
    <div className="bg-[#050507] text-[#f5f5f7]">
      <section className="mx-auto max-w-4xl px-6 py-20 space-y-8">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">FAQ</div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Frequently asked questions</h1>
        </div>
        <FaqAccordion />
      </section>
      <Footer />
    </div>
  );
}
