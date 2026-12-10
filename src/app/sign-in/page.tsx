'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, setCurrentAccountId } from '@/lib/store';
import { Btn, Card, Field, PageTitle, inputCls } from '@/components/ui';

/**
 * Local demo sign-in: any email works, no password, no server.
 * The account is stored locally and scoped to its own localStorage key.
 */
export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  const { setAccount } = useStore();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a valid email address.');
      return;
    }
    const accountId = `local-${value.replace(/[^a-z0-9]/g, '-')}`;
    setAccount(accountId, value);
    router.push('/onboarding');
  };

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Sign in" sub="Local demo sign-in — any email works. Nothing leaves this device." />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email address">
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputCls}
              required
            />
          </Field>
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
              {error}
            </p>
          ) : null}
          <Btn type="submit" className="w-full">
            Continue
          </Btn>
        </form>
        <p className="mt-4 text-sm text-[#172B29]/60">
          There is no password and no server in this release (v1). Your account is identified by
          your email on this device only. The planned Supabase backend is not wired in yet — see the
          README.
        </p>
        <p className="mt-2 text-sm">
          Just looking?{' '}
          <button
            type="button"
            className="font-semibold text-[#133632] underline"
            onClick={() => {
              setCurrentAccountId('demo');
              router.push('/demo');
            }}
          >
            Continue as demo
          </button>
        </p>
      </Card>
    </div>
  );
}
