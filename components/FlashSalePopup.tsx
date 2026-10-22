"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { GENERAL_CONTACT, telHref } from "@/lib/villa-contact";

/**
 * Site-wide flash-sale popup, mounted once in app/layout.tsx so it appears
 * on whichever page a visitor actually lands on.
 *
 * No sessionStorage/localStorage/cookie suppression by design: the popup
 * must reappear on every full page load (first visit, refresh, or a closed
 * tab reopened), for every visitor, every time. Closing it only changes
 * this component's own React state, which is why that still means "closed
 * for the rest of this page view" and "stays closed through client-side
 * <Link> navigation" — app/layout.tsx is a persistent layout that does NOT
 * remount on Next.js client-side route changes, so this component instance
 * (and its `open` state) survives in-app navigation untouched. It only
 * remounts — and therefore resets back to open — on an actual new page
 * load (hard refresh, typed URL, external link, reopened tab), which is
 * exactly the required behavior.
 *
 * No discount amount, promo code, or expiration is shown anywhere here:
 * the source image doesn't name one, and none is invented.
 */
export default function FlashSalePopup() {
  // Starts open, not "closed then flipped open in an effect": this popup is
  // meant to be visible immediately, and there's no client-only check (no
  // storage read) gating whether it should show, so there's nothing that
  // needs to wait for the client to mount — unlike the sessionStorage
  // version this replaced, there's no server/client disagreement risk here.
  const [open, setOpen] = useState(true);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const handleClose = useCallback((method: "button" | "escape" | "backdrop") => {
    setOpen(false);
    trackEvent("flash_sale_popup_close", { method });
    previouslyFocused.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!open) return;

    trackEvent("flash_sale_popup_shown", { source: "entry" });

    previouslyFocused.current = (document.activeElement as HTMLElement) ?? null;
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose("escape");
        return;
      }
      if (e.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  if (!open) return null;

  return (
    <div
      // z-[2147483647] (max 32-bit z-index), not an arbitrary high number:
      // the GHL chat widget (a <chat-widget> custom element injected by a
      // third-party script, loaded separately in app/layout.tsx) renders
      // its own launcher/greeting above typical page content and was
      // observed covering this popup's CTA on mobile at a lower z-index —
      // this guarantees the modal wins regardless of what z-index that
      // third-party script uses, without touching its own configuration.
      className="fixed inset-0 z-[2147483647] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Flash sale"
    >
      <div
        className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
        onClick={() => handleClose("backdrop")}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        className="relative z-10 flex max-h-[94dvh] w-full max-w-sm sm:max-w-md flex-col overflow-y-auto rounded-2xl sm:rounded-3xl bg-white shadow-[0_32px_80px_rgba(15,23,42,0.35)]"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={() => handleClose("button")}
          aria-label="Close flash sale popup"
          className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-md hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 transition-colors"
        >
          <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="relative w-full aspect-[3/4] shrink-0 bg-slate-100">
          <Image
            src="/media/OVTTB_Pop%20up.png"
            alt="Flash Sale Now — no promo code, no frills, book it, done. Check availability now."
            fill
            sizes="(max-width: 640px) 90vw, 420px"
            className="object-contain"
            priority
          />
        </div>

        <div className="space-y-4 p-5 sm:p-6 text-center">
          <Link
            href="/availability"
            onClick={() => {
              trackEvent("flash_sale_popup_cta_click", { cta: "check_availability" });
              handleClose("button");
            }}
            className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_4px_18px_rgba(15,23,42,0.25)] hover:bg-slate-800 transition-colors"
          >
            Check Availability Now
          </Link>

          <div className="text-sm text-slate-600">
            <div className="font-semibold text-slate-900">{GENERAL_CONTACT.name}</div>
            {GENERAL_CONTACT.role && <div>{GENERAL_CONTACT.role}</div>}
            <a
              href={telHref(GENERAL_CONTACT)}
              onClick={() => trackEvent("phone_click", { source: "flash_sale_popup" })}
              className="font-semibold text-slate-900 hover:underline hover:underline-offset-2"
            >
              {GENERAL_CONTACT.phone}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
