import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#5e6ad2]">404</div>
      <h1 className="mt-3 text-3xl font-semibold text-[#f5f5f7]">Page not found</h1>
      <p className="mt-2 text-sm text-[#8e8e98]">
        The requested gaming-zone branch or route does not exist.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-[#f5f5f7] px-6 py-2.5 text-xs font-semibold text-[#050507]"
      >
        Return Home
      </Link>
    </div>
  );
}
