import { useState, type FormEvent } from 'react';
import { X, Mail, Lock, User, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    isConfigured,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, name);
      }
      setEmail('');
      setPassword('');
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Account sign in"
      onClick={closeAuthModal}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-[#141414] border border-white/[0.1] rounded-t-2xl sm:rounded-xl p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:pb-6 pl-safe pr-safe shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-2 mb-5">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {mode === 'signin' ? 'Welcome back' : 'Create account'}
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Sync My List, progress, addons, and player preferences
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="w-11 h-11 shrink-0 flex items-center justify-center -mr-2 -mt-1 rounded-md text-neutral-400 hover:text-white hover:bg-[#242424] transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isConfigured ? (
          <div className="rounded-lg bg-[#1a1a1a] border border-white/[0.08] p-4 text-sm text-neutral-300">
            Firebase credentials are not configured in this environment. Add your{' '}
            <code className="font-mono text-xs bg-black/50 px-1.5 py-0.5 rounded">
              VITE_FIREBASE_*
            </code>{' '}
            keys to enable cloud sync. Your data is still saved locally on this device.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[#0a0a0a] border border-white/[0.06] mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`min-h-[40px] py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'signin' ? 'bg-[#242424] text-white' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`min-h-[40px] py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'signup' ? 'bg-[#242424] text-white' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-md bg-[#1a1a1a] border border-[#e50914]/40 p-3 text-xs text-neutral-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e50914]" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting}
              className="w-full min-h-[44px] flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-md bg-white text-black font-semibold text-sm hover:bg-neutral-200 active:scale-[0.99] transition disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-500">
              <div className="h-px flex-1 bg-white/10" />
              <span>or</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Display name"
                    autoComplete="name"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-md bg-[#1a1a1a] border border-white/[0.08] text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/30"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  autoComplete="email"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-md bg-[#1a1a1a] border border-white/[0.08] text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/30"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-md bg-[#1a1a1a] border border-white/[0.08] text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/30"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-[#e50914] hover:bg-[#f40612] text-white font-semibold text-sm transition active:scale-[0.99] disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
