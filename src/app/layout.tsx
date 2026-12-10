import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';

export const metadata: Metadata = {
  title: 'GameZone — Multi-Branch Gaming Slot Booking & Management Platform',
  description:
    'Real-time gaming station booking, UPI/PhonePe/GPay checkout, QR passes, live session countdowns, and multi-role administration.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased dark" suppressHydrationWarning>
      <body
        className="min-h-full flex flex-col bg-[#050507] text-[#f5f5f7] font-sans"
        suppressHydrationWarning
      >
        <Suspense fallback={<div className="h-16 border-b border-white/[0.06] bg-[#050507]" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1 pb-20 md:pb-0">{children}</main>
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
      </body>
    </html>
  );
}
