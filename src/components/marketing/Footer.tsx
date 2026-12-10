import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#050507] py-14 text-xs text-[#8e8e98]">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-[#f5f5f7]">
            <span className="h-2 w-2 rounded-full bg-[#5e6ad2]" />
            GAMEZONE
          </div>
          <p className="max-w-xs leading-relaxed">
            Multi-tenant slot reservation, QR check-in, live session telemetry, and operations
            software built for gaming lounges, PC cafés, and VR arenas.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="font-semibold text-[#f5f5f7]">Product</div>
          <div className="flex flex-col gap-2">
            <Link href="/features" className="hover:text-[#f5f5f7] transition">Features</Link>
            <Link href="/solutions" className="hover:text-[#f5f5f7] transition">Solutions</Link>
            <Link href="/pricing" className="hover:text-[#f5f5f7] transition">Pricing</Link>
            <Link href="/z/cyber-arena" className="hover:text-[#f5f5f7] transition">Live Storefront</Link>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="font-semibold text-[#f5f5f7]">Company</div>
          <div className="flex flex-col gap-2">
            <Link href="/about" className="hover:text-[#f5f5f7] transition">About</Link>
            <Link href="/faq" className="hover:text-[#f5f5f7] transition">FAQ</Link>
            <Link href="/contact" className="hover:text-[#f5f5f7] transition">Contact</Link>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="font-semibold text-[#f5f5f7]">Portals &amp; Legal</div>
          <div className="flex flex-col gap-2">
            <Link href="/account" className="hover:text-[#f5f5f7] transition">Customer Passes</Link>
            <Link href="/admin" className="hover:text-[#f5f5f7] transition">Admin Desk</Link>
            <Link href="/super-admin" className="hover:text-[#f5f5f7] transition">Super Admin</Link>
            <Link href="/privacy" className="hover:text-[#f5f5f7] transition">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#f5f5f7] transition">Terms of Service</Link>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-white/[0.06] px-6 pt-6 sm:flex-row">
        <span>&copy; 2026 GameZone (GameSlot). All rights reserved.</span>
        <span>Multi-Tenant Gaming Zone OS</span>
      </div>
    </footer>
  );
}
