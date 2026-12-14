'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, setCurrentAccountId, resolveAccountIdForEmail } from '@/lib/store';
import { isValidEmail } from '@/lib/security';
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
    if (!isValidEmail(value)) {
      setError('Enter a valid email address (254 characters or fewer).');
      return;
    }
    setAccount(resolveAccountIdForEmail(value), value);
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
              maxLength={254}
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
          This is not a secure sign-in: there is no password, no server and no cloud account in
          this release (v1). The email only picks a local profile in this browser, and it is not
          verified — anyone who can use this device or browser profile can open that profile and
          read its data. Do not reuse a sensitive address here if that matters to you.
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
