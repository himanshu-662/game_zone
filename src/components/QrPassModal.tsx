'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, QrCode, ShieldCheck, X } from 'lucide-react';

interface QrPassModalProps {
  qrToken: string;
  stationName: string;
  zoneName?: string;
  startTime: string;
  durationHours: number;
  playerCount: number;
  status: string;
  onClose: () => void;
}

export function QrPassModal({
  qrToken,
  stationName,
  zoneName,
  startTime,
  durationHours,
  playerCount,
  status,
  onClose,
}: QrPassModalProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(qrToken, {
      width: 260,
      margin: 2,
      color: { dark: '#050507', light: '#ffffff' },
    })
      .then(setDataUrl)
      .catch(() => {});
  }, [qrToken]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/15 bg-[#09090d] shadow-2xl">
        {/* Top Header */}
        <div className="relative border-b border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-[#8e8e98] hover:text-[#f5f5f7] transition"
            aria-label="Close QR Pass"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5e6ad2]/40 bg-[#5e6ad2]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a5b4fc]">
            <QrCode className="h-3.5 w-3.5" />
            Digital Boarding Pass
          </div>

          <h3 className="mt-3 text-xl font-semibold tracking-tight text-[#f5f5f7]">{stationName}</h3>
          {zoneName && <p className="mt-0.5 text-xs text-[#8e8e98]">{zoneName}</p>}

          {/* Ticket Stub Cutouts */}
          <div className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full border border-white/15 bg-[#050507]" />
          <div className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full border border-white/15 bg-[#050507]" />
        </div>

        {/* QR Code with Scanline & Corner Reticles */}
        <div className="p-6 text-center">
          <div className="relative mx-auto inline-block rounded-2xl border border-white/15 bg-[#050507] p-3">
            <span className="absolute left-1.5 top-1.5 h-3 w-3 border-l-2 border-t-2 border-[#5e6ad2]" />
            <span className="absolute right-1.5 top-1.5 h-3 w-3 border-r-2 border-t-2 border-[#5e6ad2]" />
            <span className="absolute bottom-1.5 left-1.5 h-3 w-3 border-b-2 border-l-2 border-[#5e6ad2]" />
            <span className="absolute bottom-1.5 right-1.5 h-3 w-3 border-b-2 border-r-2 border-[#5e6ad2]" />

            <div className="relative overflow-hidden rounded-xl bg-white p-1">
              {dataUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dataUrl}
                    alt={`QR Pass ${qrToken}`}
                    className="block h-48 w-48"
                  />
                  <div className="animate-scanline pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#5e6ad2] to-transparent shadow-[0_0_12px_#5e6ad2]" />
                </>
              ) : (
                <div className="flex h-48 w-48 items-center justify-center text-xs text-[#8e8e98]">
                  Generating QR...
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-sm font-semibold tracking-widest text-[#f5f5f7]">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            {qrToken}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#8e8e98]">Duration</div>
              <div className="mt-0.5 font-semibold text-[#f5f5f7] tabular-nums">{durationHours}h</div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#8e8e98]">Players</div>
              <div className="mt-0.5 font-semibold text-[#f5f5f7] tabular-nums">{playerCount}</div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#8e8e98]">Status</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 font-semibold uppercase text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                {status}
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-[#8e8e98] leading-relaxed">
            Starts <span className="text-[#f5f5f7] font-medium">{new Date(startTime).toLocaleString()}</span>.
            Present this pass at the Admin Desk to start your live timer.
          </p>
        </div>
      </div>
    </div>
  );
}
