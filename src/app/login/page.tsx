'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, ShieldCheck, Ticket, UserPlus } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'invite'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [inviteToken, setInviteToken] = useState('');

  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [devHint, setDevHint] = useState<string | null>(null);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function getDeviceId(): string {
    if (typeof window === 'undefined') return 'browser';
    let id = window.localStorage.getItem('gz_device_id');
    if (!id) {
      id = `dev-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem('gz_device_id', id);
    }
    return id;
  }

  function redirectByRole(role?: string) {
    if (role === 'super_admin') router.push('/super-admin');
    else if (role === 'admin') router.push('/admin');
    else router.push('/account');
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (challengeId) {
        const res = await fetch('/api/auth/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ challengeId, code: otpCode }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Verification failed.');
          setLoading(false);
          return;
        }
        redirectByRole(data.user?.role);
        return;
      }

      if (mode === 'invite') {
        const res = await fetch('/api/auth/accept-invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: inviteToken, password, phone }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not accept invitation.');
          setLoading(false);
          return;
        }
        redirectByRole(data.user?.role);
        return;
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password, deviceId: getDeviceId() }
          : { email, password, fullName, phone };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.status === 202 && data.requiresVerification) {
        setChallengeId(data.challengeId);
        setDevHint(data.verificationHint ?? null);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }

      redirectByRole(data.user?.role);
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-16 lg:flex-row lg:items-start">
      <div className="flex-1 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#8e8e98]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5e6ad2]" />
            Access Portal
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#f5f5f7]">
            {challengeId
              ? 'Security Verification'
              : mode === 'login'
              ? 'Sign in to GameZone'
              : mode === 'register'
              ? 'Customer Registration'
              : 'Accept Admin Invitation'}
          </h1>
          <p className="mt-1.5 text-xs text-[#8e8e98]">
            {challengeId
              ? 'Enter the 6-digit verification code sent to your device'
              : mode === 'register'
              ? 'Public registration creates a Customer account'
              : mode === 'invite'
              ? 'Admin accounts require a Super Admin invitation token'
              : 'Sign in with your Customer, Admin, or Super Admin credentials'}
          </p>
        </div>

        {!challengeId && (
          <div className="mb-6 grid grid-cols-3 rounded-full border border-white/[0.08] bg-[#050507] p-1">
            {(['login', 'register', 'invite'] as const).map((tabKey) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => {
                  setMode(tabKey);
                  setError('');
                }}
                className={`rounded-full py-2 text-xs font-medium transition ${
                  mode === tabKey
                    ? 'bg-[#f5f5f7] text-[#050507] font-semibold'
                    : 'text-[#8e8e98] hover:text-[#f5f5f7]'
                }`}
              >
                {tabKey === 'login' ? 'Sign in' : tabKey === 'register' ? 'Register' : 'Admin invite'}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {challengeId ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">
                6-Digit Verification Code
              </label>
              <input
                required
                maxLength={6}
                minLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-3 text-center font-mono text-lg tracking-widest text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
              />
              {devHint && (
                <p className="mt-2.5 text-xs text-amber-300">
                  Sandbox OTP: <code className="font-mono font-bold">{devHint}</code>
                </p>
              )}
            </div>
          ) : mode === 'invite' ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Invitation Token</label>
                <input
                  required
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="INV-XXXXXXXXXXXX"
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 font-mono text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Phone</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Set Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>
            </>
          ) : (
            <>
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Full Name</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Kabir Sharma"
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Phone</label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#8e8e98]">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-white/10 bg-[#050507] px-4 py-2.5 text-sm text-[#f5f5f7] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#f5f5f7] py-3 text-sm font-semibold text-[#050507] hover:bg-white disabled:opacity-50 transition"
          >
            {challengeId ? (
              <ShieldCheck className="h-4 w-4" />
            ) : mode === 'login' ? (
              <KeyRound className="h-4 w-4" />
            ) : mode === 'invite' ? (
              <Ticket className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {loading
              ? 'Please wait...'
              : challengeId
              ? 'Verify & Sign In'
              : mode === 'login'
              ? 'Sign in'
              : mode === 'invite'
              ? 'Activate Admin Account'
              : 'Create Customer Account'}
          </button>
        </form>
      </div>

      {/* Security Policy Card */}
      <div className="lg:w-80 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#f5f5f7]">
          <ShieldCheck className="h-4 w-4 text-[#5e6ad2]" />
          Security Model
        </h2>
        <ul className="space-y-3 text-xs text-[#8e8e98] leading-relaxed">
          <li>
            <strong className="text-[#f5f5f7]">Customers</strong> register publicly to book slots,
            pay via UPI, PhonePe, or Google Pay, and access QR passes.
          </li>
          <li>
            <strong className="text-[#f5f5f7]">Admins</strong> join via Super Admin invitations with
            scoped permissions and 2FA verification.
          </li>
          <li>
            <strong className="text-[#f5f5f7]">Super Admin</strong> is privately provisioned via
            server environment variables.
          </li>
        </ul>
      </div>
    </div>
  );
}
