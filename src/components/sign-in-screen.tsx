"use client";

import { useState } from "react";
import { allowedEmailDomain, supabase } from "@/lib/supabase";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

const domainNotice = `That account isn't on the ${allowedEmailDomain} domain. Try your work email.`;

function LineIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg className="login-icon shrink-0" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {children}
    </svg>
  );
}

export function SignInScreen({ rejected }: { rejected: boolean }) {
  const [message, setMessage] = useState<string | null>(rejected ? domainNotice : null);
  const [busy, setBusy] = useState(false);

  async function google() {
    if (!supabase) {
      setMessage("Supabase is not configured.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        skipBrowserRedirect: true,
        queryParams: { hd: allowedEmailDomain, prompt: "select_account" },
      },
    });
    if (error || !data.url) {
      setBusy(false);
      setMessage(error?.message || "Google sign-in did not start.");
      return;
    }
    try {
      const response = await fetch(data.url);
      const body = await response.text();
      if (!response.ok || body.includes("provider is not enabled")) {
        setBusy(false);
        setMessage("Google sign-in is switched off in Supabase. It needs a Google OAuth client ID and secret.");
        return;
      }
    } catch {
      // The check could not be read. Continue to Google.
    }
    window.location.assign(data.url);
  }

  return (
    <div className="login-screen font-sans">
      <div className="login-shade" aria-hidden="true" />
      <div className="login-noise" aria-hidden="true" />
      <div className="login-crown" aria-hidden="true" />
      <div className="login-grid">
        <div className="login-copy login-rise">
            <a href="https://www.weidert.com/" className="login-logo login-focus mb-8 w-fit lg:mb-0">
              <img src="/weidert-logo.svg" alt="Weidert Group" className="h-8 w-auto" />
            </a>
            <h1 className="login-title font-display">Weidert Works</h1>
            <span className="mt-6 block h-1 w-16 rounded-full bg-[var(--login-accent)]" />
            <p className="mt-4 max-w-xl text-[16px] leading-[1.6] text-[var(--login-body)]">
              The internal home for how Weidert runs: On the Business and How We Work.
            </p>
            <ul className="login-points">
              <li className="flex items-start gap-3 text-[15px] leading-[1.6]">
                <LineIcon>
                  <rect x="3" y="3" width="14" height="14" rx="2" />
                  <path d="M7 8h6M7 12h4" />
                </LineIcon>
                <span>
                  <span className="block font-medium text-[var(--login-heading)]">On the Business</span>
                  <span className="login-desc">Rocks, projects, and fixes the agency is working through.</span>
                </span>
              </li>
              <li className="flex items-start gap-3 text-[15px] leading-[1.6]">
                <LineIcon>
                  <path d="M5 3.5h7.5L16 7v9.5H5v-13z" />
                  <path d="M12.5 3.5V7H16M8 11h5M8 14h3" />
                </LineIcon>
                <span>
                  <span className="block font-medium text-[var(--login-heading)]">How We Work</span>
                  <span className="login-desc">The shared documentation the agency runs on.</span>
                </span>
              </li>
            </ul>
        </div>
        <main className="login-main">
          <div className="login-card login-rise-late">
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-[var(--login-accent)]">Sign in</p>
            <h2 className="mt-3 font-display text-[28px] leading-none tracking-tight text-[var(--login-heading)]">Welcome back</h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-[var(--login-body)]">
              Use your @{allowedEmailDomain} Google account.
            </p>
            <button
              type="button"
              onClick={google}
              disabled={busy}
              className="login-google login-focus mt-8 flex w-full items-center justify-center gap-3 bg-white px-4 text-sm font-medium text-ink disabled:cursor-wait"
            >
              {busy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/20 border-t-ink motion-reduce:animate-none" aria-hidden />
              ) : (
                <GoogleMark />
              )}
              {busy ? "Signing in…" : "Continue with Google"}
            </button>
            {message && (
              <p
                className="mt-4 flex items-start gap-2 rounded-[var(--login-radius-button)] border border-[var(--login-error-border)] bg-[var(--login-error)] px-3 py-3 text-[15px] leading-[1.6] text-[var(--login-error-text)]"
                role="status"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" className="mt-0.5 shrink-0" fill="none" aria-hidden="true">
                  <circle cx="9" cy="9" r="7.25" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M9 5.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <circle cx="9" cy="12.25" r="0.75" fill="currentColor" />
                </svg>
                <span>{message}</span>
              </p>
            )}
            <p className="mt-6 text-[15px] leading-[1.6] text-[var(--login-muted)]">
              Trouble signing in?{" "}
              <a href="mailto:it@weidert.com" className="login-help login-focus underline">
                Contact IT.
              </a>
            </p>
          </div>
        </main>
        <footer className="login-footer login-rise">© 2026 Weidert Group · Appleton, WI</footer>
      </div>
    </div>
  );
}
