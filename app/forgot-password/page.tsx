"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useBranding } from "@/lib/installation/use-branding";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, ArrowRight, Mail, MessageSquare, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const { branding, loading: brandingLoading } = useBranding();
  const companyName = branding.companyName || "SleepReply AI";

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) throw resetError;

      setNotice(
        "If an account exists for this email, a password reset link will be sent. Please check your inbox and spam folder."
      );
      setEmail("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to request a password reset. Please try again."
      );
    } finally {
      setLoading(false);
    }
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
          <Link href="/" className="sr-auth-logo" aria-label={`${companyName} home`}>
            <div className="sr-auth-logo-icon">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={`${companyName} logo`}
                  style={{ width: 28, height: 28, objectFit: "contain" }}
                />
              ) : (
                <MessageSquare size={22} />
              )}
              <span />
            </div>
            <span>{companyName}</span>
          </Link>

          <div className="sr-auth-left-content">
            <div className="sr-auth-badge">✦ ACCOUNT RECOVERY</div>
            <h1>
              Get back to work.
              <span> We’ll help you reset.</span>
            </h1>
            <p>
              Request a secure password reset link and get back into your {companyName}
              workspace.
            </p>

            <div className="sr-auth-feature-list">
              <div>
                <div className="sr-auth-feature-icon">
                  <CheckCircle2 size={18} />
                </div>
                <section>
                  <strong>Secure reset link</strong>
                  <span>We’ll email a link to help you choose a new password.</span>
                </section>
              </div>
              <div>
                <div className="sr-auth-feature-icon">
                  <Mail size={18} />
                </div>
                <section>
                  <strong>Check your inbox</strong>
                  <span>Remember to check your spam or junk folder too.</span>
                </section>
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
              <Link href="/" className="sr-auth-logo" aria-label={`${companyName} home`}>
                <div className="sr-auth-logo-icon">
                  {branding.logoUrl ? (
                    <img
                      src={branding.logoUrl}
                      alt={`${companyName} logo`}
                      style={{ width: 27, height: 27, objectFit: "contain" }}
                    />
                  ) : (
                    <MessageSquare size={21} />
                  )}
                  <span />
                </div>
                <span>{companyName}</span>
              </Link>
            </div>

            <div className="sr-auth-form-heading">
              <div className="sr-auth-welcome-icon">
                <Mail size={21} />
              </div>
              <h2>Forgot your password?</h2>
              <p>
                {branding.welcomeMessage ||
                  `Enter the email address associated with your ${companyName} account.`}
              </p>
            </div>

            <form className="sr-auth-form" onSubmit={handleReset}>
              <label>
                Email address
                <div className="sr-auth-input-wrapper">
                  <Mail size={17} />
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

              {error && (
                <div className="sr-auth-error" role="alert">
                  {error}
                </div>
              )}

              {notice && (
                <div className="sr-auth-notice" role="status">
                  {notice}
                </div>
              )}

              <button
                className="sr-auth-submit"
                type="submit"
                disabled={loading || brandingLoading}
              >
                {loading ? "Sending reset link..." : "Send password reset link"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="sr-auth-signup">
              Remembered your password?
              <Link href="/login">
                <ArrowLeft size={14} /> Back to login
              </Link>
            </div>

            <div className="sr-auth-terms">
              Need an account? <Link href="/signup">Create one here</Link>.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
