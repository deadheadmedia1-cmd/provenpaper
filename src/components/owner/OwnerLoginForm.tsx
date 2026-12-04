"use client";
import { useState, useTransition } from "react";
import { Brand, Icon } from "@/components/Icon";
import Toast, { useToast } from "@/components/Toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const RESET_TOAST = {
  tone: "success" as const,
  title: "Check your email",
  detail:
    "If that account exists, we sent a reset link. It may take a few minutes.",
};

export default function OwnerLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [resetPending, startReset] = useTransition();
  const { toast, ticket, show, dismiss } = useToast();
  const busy = pending || resetPending;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) {
          setError(authError.message);
          show({
            tone: "error",
            title: "Sign-in needed",
            detail: authError.message,
          });
          return;
        }
        window.location.reload();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Login failed";
        setError(message);
        show({ tone: "error", title: "Sign-in needed", detail: message });
      }
    });
  }

  function onForgot() {
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter your email to receive a reset link.");
      show({
        tone: "error",
        title: "Email needed",
        detail: "Enter the email on your owner account, then try again.",
      });
      return;
    }
    startReset(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const origin = window.location.origin;
        await supabase.auth.resetPasswordForEmail(trimmed, {
          redirectTo: `${origin}/owner/update-password/`,
        });
        setError("");
        show(RESET_TOAST);
      } catch {
        show(RESET_TOAST);
      }
    });
  }

  return (
    <div className="portal-card owner-login-card">
      <Toast toast={toast} ticket={ticket} onDismiss={dismiss} />
      <div className="owner-login-brand">
        <Brand href="/" />
      </div>
      <span className="portal-eyebrow">OWNER PORTAL</span>
      <h2>Sign in</h2>
      <p className="portal-meta">
        Use the ProvenPaper owner account. Multi-factor authentication stays on
        in Auth.
      </p>
      <form className="portal-form" onSubmit={onSubmit}>
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? (
          <p className="owner-alert" role="alert">
            <Icon name="shield" size={16} />
            <span>{error}</span>
          </p>
        ) : null}
        <button className="button button-navy" type="submit" disabled={busy}>
          {pending ? (
            <span className="wait-dot" aria-hidden="true" />
          ) : null}
          {pending ? "Signing in…" : "Sign in"}
          {!pending ? <Icon name="arrow" size={16} /> : null}
        </button>
        <button
          className="portal-text-btn"
          type="button"
          onClick={onForgot}
          disabled={busy}
        >
          {resetPending ? "Sending reset link…" : "Forgot password?"}
        </button>
      </form>
    </div>
  );
}
