"use client";
import { useCallback, useEffect, useId, useState } from "react";
import { Icon, type IconName } from "./Icon";

export type ToastTone = "success" | "error" | "info";

export type ToastPayload = {
  tone: ToastTone;
  title: string;
  detail?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  durationMs?: number;
};

export type ToastState = ToastPayload | null;

const TONE_ICON: Record<ToastTone, IconName> = {
  success: "check",
  error: "shield",
  info: "spark",
};

export function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  const [ticket, setTicket] = useState(0);
  const dismiss = useCallback(() => setToast(null), []);
  const show = useCallback((next: ToastPayload) => {
    setToast(next);
    setTicket((n) => n + 1);
  }, []);
  return { toast, ticket, show, dismiss };
}

export default function Toast({
  toast,
  ticket = 0,
  onDismiss,
  durationMs = 6500,
  placement = "page",
}: {
  toast: ToastState;
  ticket?: number;
  onDismiss: () => void;
  durationMs?: number;
  placement?: "page" | "dialog";
}) {
  const liveId = useId();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setLeaving(false);
  }, [ticket, toast]);

  useEffect(() => {
    if (!toast || leaving) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setLeaving(true);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [toast, leaving]);

  useEffect(() => {
    if (!toast || leaving) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!reduceMotion) return;
    const life = toast.actionLabel
      ? Math.max(toast.durationMs ?? durationMs, 9000)
      : (toast.durationMs ?? durationMs);
    const id = window.setTimeout(() => setLeaving(true), life);
    return () => window.clearTimeout(id);
  }, [toast, leaving, ticket, durationMs]);

  if (!toast) return null;

  const life = toast.actionLabel
    ? Math.max(toast.durationMs ?? durationMs, 9000)
    : (toast.durationMs ?? durationMs);

  return (
    <div
      className={`app-toast-layer ${placement === "dialog" ? "is-dialog" : ""}`}
      aria-live={toast.tone === "error" ? "assertive" : "polite"}
    >
      <div
        key={ticket}
        id={liveId}
        className={`app-toast app-toast-${toast.tone}${leaving ? " is-leaving" : ""}`}
        role={toast.tone === "error" ? "alert" : "status"}
        onAnimationEnd={(event) => {
          if (event.animationName === "toast-out") onDismiss();
        }}
      >
        <button
          type="button"
          className="app-toast-dismiss"
          onClick={() => setLeaving(true)}
          aria-label="Dismiss notification"
        >
          <Icon name="close" size={16} />
        </button>
        <span className="app-toast-icon" aria-hidden="true">
          <Icon name={TONE_ICON[toast.tone]} size={20} />
        </span>
        <div className="app-toast-copy">
          <strong>{toast.title}</strong>
          {toast.detail ? <p>{toast.detail}</p> : null}
        </div>
        {toast.actionLabel ? (
          toast.actionHref ? (
            <a
              className="button button-navy app-toast-action"
              href={toast.actionHref}
              onClick={onDismiss}
            >
              {toast.actionLabel}
              <Icon name="arrow" size={16} />
            </a>
          ) : (
            <button
              type="button"
              className="button button-navy app-toast-action"
              onClick={() => {
                toast.onAction?.();
                onDismiss();
              }}
            >
              {toast.actionLabel}
              <Icon name="arrow" size={16} />
            </button>
          )
        ) : null}
        <span
          className="app-toast-progress"
          style={{ animationDuration: `${life}ms` }}
          onAnimationEnd={(event) => {
            event.stopPropagation();
            if (event.animationName === "toast-progress") setLeaving(true);
          }}
        />
      </div>
    </div>
  );
}
