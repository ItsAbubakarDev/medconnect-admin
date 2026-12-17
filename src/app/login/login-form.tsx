"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent, Ref } from "react";

import { Alert, Button, Field, Input } from "@/components/ui";
import { ApiError, messageOf } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatCountdown, useRetryCooldown } from "@/lib/use-retry-cooldown";

// 2FA: re-enable. Sign-in is email + password for now; the backend accepts an optional `code`
// behind a server setting that is off. When it's switched on, set this to true: the 6-digit code
// field below is shown, required, and sent as `code`.
const TWO_FACTOR_CODE = false;

/** Only same-site paths are honoured, so ?next= can't bounce anyone to another site. */
function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : null;
}

function loginError(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return error.message && !error.message.startsWith("Request failed")
      ? error.message
      : `The email${TWO_FACTOR_CODE ? ", password or code" : " or password"} is incorrect.`;
  }
  if (error instanceof ApiError && error.status === 429) {
    return error.message || "Too many sign-in attempts. Please wait and try again.";
  }
  return messageOf(error);
}

/** The authenticator code (TOTP). Not rendered while TWO_FACTOR_CODE is false. */
function CodeField({ value, onChange, inputRef }: { value: string; onChange: (code: string) => void; inputRef?: Ref<HTMLInputElement> }) {
  return (
    <Field
      label="6-digit code"
      htmlFor="code"
      hint="From your authenticator app. Each code works once; if you've just used it, wait for the next one."
    >
      <Input
        ref={inputRef}
        id="code"
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        suppressHydrationWarning
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className="font-mono tracking-[0.3em]"
      />
    </Field>
  );
}

export function LoginForm() {
  const { status, login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const cooldown = useRetryCooldown(() => setError(null));

  // Already signed in (another tab, or a reload): straight on.
  useEffect(() => {
    if (status === "authenticated") router.replace(next ?? "/");
  }, [status, next, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting || cooldown.secondsLeft > 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password, TWO_FACTOR_CODE ? code : undefined);
      router.replace(next ?? "/");
    } catch (err) {
      setError(loginError(err));
      cooldown.noteError(err);
      setSubmitting(false);
      setCode(""); // a code works once and only for a short while
    }
  }

  const waiting = cooldown.secondsLeft > 0;
  // Not disabled while fields look empty: browsers' autofill only reveals saved credentials once
  // the page is interacted with. The inputs' `required` / `pattern` stop an incomplete form.

  return (
    <div className="flex flex-1 items-start justify-center bg-slate-50 px-4 py-12 sm:py-20">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 text-lg font-bold text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" />
            </svg>
          </span>
          <span>
            hamaradoctor <span className="text-brand-700">Admin</span>
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h1 className="text-xl font-bold text-ink">Sign in</h1>
          <p className="mt-1 text-sm text-slate-600">For hamaradoctor staff only.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {next && !error && <Alert tone="info">Please sign in to continue.</Alert>}
            {/* suppressHydrationWarning: browser extensions (e.g. temp-mail, password managers)
                add attributes to these inputs before React hydrates. */}
            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                type="email"
                autoComplete="username"
                required
                suppressHydrationWarning
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                suppressHydrationWarning
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {TWO_FACTOR_CODE && <CodeField value={code} onChange={setCode} />}
            {error && <Alert tone={waiting ? "warning" : "error"}>{error}</Alert>}
            <Button type="submit" className="w-full" size="lg" disabled={submitting || waiting}>
              {waiting ? `Try again in ${formatCountdown(cooldown.secondsLeft)}` : submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
