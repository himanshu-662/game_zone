'use client';

import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import Link from 'next/link';
import { useRef, type ReactNode } from 'react';

interface MagneticButtonProps {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  className?: string;
}

export function MagneticButton({
  href,
  onClick,
  children,
  variant = 'primary',
  className = '',
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.5 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * 0.18);
    y.set(dy * 0.18);
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  const baseStyles =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2.5 rounded-full bg-[#f5f5f7] px-7 py-3.5 text-sm font-semibold text-[#050507] transition-colors hover:bg-white shadow-[0_0_40px_-10px_rgba(255,255,255,0.35)]'
      : 'inline-flex items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.03] px-7 py-3.5 text-sm font-medium text-[#f5f5f7] backdrop-blur-md transition-colors hover:border-white/35 hover:bg-white/[0.07]';

  return (
    <motion.div
      ref={ref}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="inline-block"
    >
      {href ? (
        <Link href={href} className={`${baseStyles} ${className}`}>
          {children}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={`${baseStyles} ${className}`}>
          {children}
        </button>
      )}
    </motion.div>
  );
}
