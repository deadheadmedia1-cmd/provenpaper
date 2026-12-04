"use client";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import Toast, { useToast } from "@/components/Toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function OwnerUpdatePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [pending, startTransition] = useTransition();
  const { toast, ticket, show, dismiss } = useToast();

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let cancelled = false;

    async function syncRecoverySession() {
      try {
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(
          window.location.hash.replace(/^#/, ""),
        );
        const code = params.get("code");
        const { data: existing } = await supabase.auth.getSession();
        if (code && !existing.session) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            if (cancelled) return;
            setError(exchangeError.message);
            setHasSession(false);
            setReady(true);
            return;
          }
          window.history.replaceState({}, "", "/owner/update-password/");
        } else if (
          !existing.session &&
          (hashParams.get("access_token") || hashParams.get("type") === "recovery")
        ) {
          const { data: hashed } = await supabase.auth.getSession();
          if (cancelled) return;
          setHasSession(Boolean(hashed.session));
          setReady(true);
          return;
        }
        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        setHasSession(Boolean(data.session));
        setReady(true);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Reset link failed");
        setHasSession(false);
        setReady(true);
      }
    }

    void syncRecoverySession();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setHasSession(true);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { error: updateError } = await supabase.auth.updateUser({
          password,
        });
        if (updateError) {
          setError(updateError.message);
          show({
            tone: "error",
            title: "Could not update",
            detail: updateError.message,
          });
          return;
        }
        show({
          tone: "success",
          title: "Password updated",
          detail: "Continue to the owner portal.",
        });
        window.location.assign("/owner/");
      } catch (err) {
        const message = err instanceof Error ? err.message : "Update failed";
        setError(message);
        show({ tone: "error", title: "Could not update", detail: message });
      }
    });
  }

  return (
    <div className="portal-card owner-login-card">
      <Toast toast={toast} ticket={ticket} onDismiss={dismiss} />
      <span className="portal-eyebrow">OWNER PORTAL</span>
      <h2>Set a new password</h2>
      {!ready ? (
        <p className="portal-meta">
          <span className="wait-dot" aria-hidden="true" />
          Checking your reset link…
        </p>
      ) : !hasSession ? (
        <p className="owner-alert" role="alert">
          <Icon name="shield" size={16} />
          <span>
            This reset link is invalid or expired. Request a new one from the
            sign-in page.
          </span>
        </p>
      ) : (
        <>
          <p className="portal-meta">
            Choose a new password for your ProvenPaper owner account.
          </p>
          <form className="portal-form" onSubmit={onSubmit}>
            <label>
              New password
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            {error ? (
              <p className="owner-alert" role="alert">
                <Icon name="shield" size={16} />
                <span>{error}</span>
              </p>
            ) : null}
            <button
              className="button button-navy"
              type="submit"
              disabled={pending}
            >
              {pending ? (
                <span className="wait-dot" aria-hidden="true" />
              ) : null}
              {pending ? "Updating…" : "Update password"}
              {!pending ? <Icon name="arrow" size={16} /> : null}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
