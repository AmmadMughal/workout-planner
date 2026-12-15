'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, setCurrentAccountId, resolveAccountIdForEmail } from '@/lib/store';
import { isValidEmail } from '@/lib/security';
import { Btn, Card, Field, PageTitle, inputCls } from '@/components/ui';

/**
 * A profile on this device, not a sign-in: the email is unverified, there is
 * no password and no server, and it only separates profiles in this browser.
 * The /sign-in route is kept so existing links keep working.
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
      <PageTitle title="Your profile on this device" sub="No password and no cloud account. An email here only separates profiles in this browser." />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email (only used to separate profiles in this browser)">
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
            Open my profile
          </Btn>
        </form>
        <p className="mt-4 text-sm text-[#172B29]/60">
          This is not a secure account: the email is not verified and the data is not encrypted, so
          anyone who can use this device or browser profile can open that profile and read its data.
          Don&apos;t use a sensitive email here if that matters to you.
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
            Look at the sample data instead
          </button>
        </p>
      </Card>
    </div>
  );
}
