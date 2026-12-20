"use client";

import React, { useState } from "react";
import { useBranding } from "@/lib/installation/use-branding";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type IconName =
  | "eye"
  | "eyeOff"
  | "mail"
  | "lock"
  | "arrow"
  | "sparkles"
  | "message"
  | "zap"
  | "shield";

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "eye":
      return (
        <svg {...common}>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );

    case "eyeOff":
      return (
        <svg {...common}>
          <path d="m3 3 18 18" />
          <path d="M10.6 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 4.1" />
          <path d="M6.2 6.3C3.5 8.1 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </svg>
      );

    case "mail":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );

    case "lock":
      return (
        <svg {...common}>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <path d="M12 14v3" />
        </svg>
      );

    case "arrow":
      return (
        <svg {...common}>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );

    case "sparkles":
      return (
        <svg {...common}>
          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
          <path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" />
          <path d="m5 2 .7 1.8L7.5 4.5l-1.8.7L5 7l-.7-1.8L2.5 4.5l1.8-.7L5 2Z" />
        </svg>
      );

    case "message":
      return (
        <svg {...common}>
          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.1A8.5 8.5 0 1 1 21 11.5Z" />
          <path d="M8 11h8M8 14h5" />
        </svg>
      );

    case "zap":
      return (
        <svg {...common}>
          <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z" />
        </svg>
      );

    case "shield":
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }

  return null;
}

export default function LoginPage() {
  const router = useRouter();

  const { branding, loading: brandingLoading } = useBranding();

  const companyName = branding.companyName || "SleepReply AI";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (signInError) {
        setError(
          signInError.message === "Invalid login credentials"
            ? "Email or password is incorrect. If you are new, create an account first."
            : signInError.message
        );

        return;
      }

      // Successful authentication.
      // Redirect to the dashboard page created at:
      // app/dashboard/dashboard/page.tsx

      router.replace("/dashboard/dashboard");

      router.refresh();
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin() {
    setError(
      "Demo sign-in requires a real Supabase demo account. Use your registered account or create one first."
    );
  }

  return (
    <main className="sr-auth-page">
      <div className="sr-auth-background" aria-hidden="true">
        <div className="sr-auth-glow sr-auth-glow-one" />
        <div className="sr-auth-glow sr-auth-glow-two" />
        <div className="sr-auth-grid" />
      </div>

      <div className="sr-auth-container">
        <section className="sr-auth-left">
          <Link
            href="/"
            className="sr-auth-logo"
            aria-label={`${companyName} home`}
          >
            <div className="sr-auth-logo-icon">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={`${companyName} logo`}
                  style={{
                    width: 28,
                    height: 28,
                    objectFit: "contain",
                  }}
                />
              ) : (
                <Icon name="message" size={22} />
              )}

              <span />
            </div>

            <span>{companyName}</span>
          </Link>

          <div className="sr-auth-left-content">
            <div className="sr-auth-badge">
              <Icon name="sparkles" size={14} />
              YOUR AI CUSTOMER ASSISTANT
            </div>

            <h1>
              Your business never sleeps.
              <span> Neither does your AI.</span>
            </h1>

            <p>
              Deliver faster responses, close more deals, and give every
              customer the attention they deserve. All from one intelligent
              workspace.
            </p>

            <div className="sr-auth-feature-list">
              <div>
                <div className="sr-auth-feature-icon">
                  <Icon name="zap" size={18} />
                </div>

                <section>
                  <strong>Always-on AI replies</strong>
                  <span>Respond to customers around the clock.</span>
                </section>
              </div>

              <div>
                <div className="sr-auth-feature-icon">
                  <Icon name="message" size={18} />
                </div>

                <section>
                  <strong>One unified inbox</strong>
                  <span>Manage customer conversations in one place.</span>
                </section>
              </div>

              <div>
                <div className="sr-auth-feature-icon">
                  <Icon name="shield" size={18} />
                </div>

                <section>
                  <strong>Built for growing businesses</strong>
                  <span>
                    Automate support without losing your brand voice.
                  </span>
                </section>
              </div>
            </div>

            <div className="sr-auth-preview">
              <div className="sr-auth-preview-header">
                <div className="sr-auth-preview-avatar">AI</div>

                <div>
                  <strong>{companyName} Assistant</strong>

                  <span>
                    <i /> Online and ready
                  </span>
                </div>

                <div className="sr-auth-preview-sparkle">
                  <Icon name="sparkles" size={17} />
                </div>
              </div>

              <div className="sr-auth-preview-message customer">
                Hi! Do you have a premium plan for small businesses?
              </div>

              <div className="sr-auth-preview-message assistant">
                Absolutely! Our Premium plan is perfect for growing businesses.
                I can help you get started today.
              </div>

              <div className="sr-auth-preview-footer">
                <span>AI-powered customer conversations</span>
                <Icon name="sparkles" size={13} />
              </div>
            </div>
          </div>

          <div className="sr-auth-left-footer">
            © {new Date().getFullYear()} {companyName}. All rights reserved.
          </div>
        </section>

        <section className="sr-auth-right">
          <div className="sr-auth-form-wrapper">
            <div className="sr-auth-mobile-logo">
              <Link
                href="/"
                className="sr-auth-logo"
                aria-label={`${companyName} home`}
              >
                <div className="sr-auth-logo-icon">
                  <Icon name="message" size={21} />
                  <span />
                </div>

                <span>
                  SleepReply<span className="sr-auth-logo-ai">AI</span>
                </span>
              </Link>
            </div>

            <div className="sr-auth-form-heading">
              <div className="sr-auth-welcome-icon">
                <Icon name="lock" size={21} />
              </div>

              <h2>Welcome back</h2>

              <p>
                {branding.welcomeMessage ||
                  `Sign in to your ${companyName} workspace and pick up where you left off.`}
              </p>
            </div>

            <form className="sr-auth-form" onSubmit={handleLogin}>
              <label>
                Email address

                <div className="sr-auth-input-wrapper">
                  <Icon name="mail" size={17} />

                  <input
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </label>

              <label>
                Password

                <div className="sr-auth-input-wrapper">
                  <Icon name="lock" size={17} />

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} size={17} />
                  </button>
                </div>
              </label>

              <div className="sr-auth-form-options">
                <label className="sr-auth-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />

                  <span>Remember me</span>
                </label>

                <Link href="/forgot-password">Forgot password?</Link>
              </div>

              {error ? (
                <div className="sr-auth-error" role="alert">
                  {error}
                </div>
              ) : null}

              <button
                className="sr-auth-submit"
                type="submit"
                disabled={loading || brandingLoading}
              >
                {loading ? (
                  <>
                    <span className="sr-auth-spinner" />
                    Signing you in...
                  </>
                ) : (
                  <>
                    Sign in to your account
                    <Icon name="arrow" size={17} />
                  </>
                )}
              </button>
            </form>

            <div className="sr-auth-divider">
              <span>OR</span>
            </div>

            <button
              type="button"
              className="sr-auth-demo-button"
              onClick={handleDemoLogin}
              disabled={loading}
            >
              <Icon name="sparkles" size={17} />
              Enter demo dashboard
            </button>

            <div className="sr-auth-signup">
              Don&apos;t have an account?

              <Link href="/signup">
                Create an account <Icon name="arrow" size={14} />
              </Link>
            </div>

            <div className="sr-auth-terms">
              By continuing, you agree to our{" "}
              <Link href="/terms">Terms of Service</Link> and{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}