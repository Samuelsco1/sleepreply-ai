"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ArrowRight, MessageSquare, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useBranding } from "@/lib/installation/use-branding";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { branding, loading: brandingLoading } = useBranding();
  const companyName = branding.companyName || "SleepReply AI";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleUpdatePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      setSuccess(true);
      setNotice("Your password has been updated successfully. You can now sign in with your new password.");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your password. Please open the reset link from your email and try again."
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
            <div className="sr-auth-badge">✦ SECURE ACCOUNT RECOVERY</div>
            <h1>
              A fresh start.
              <span> A safer password.</span>
            </h1>
            <p>
              Choose a new password to securely regain access to your {companyName} workspace.
            </p>

            <div className="sr-auth-feature-list">
              <div>
                <div className="sr-auth-feature-icon">
                  <CheckCircle2 size={18} />
                </div>
                <section>
                  <strong>Protect your account</strong>
                  <span>Choose a unique password that you do not use elsewhere.</span>
                </section>
              </div>
              <div>
                <div className="sr-auth-feature-icon">
                  <Lock size={18} />
                </div>
                <section>
                  <strong>Secure password update</strong>
                  <span>Your password is updated through your authentication provider.</span>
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
                <Lock size={21} />
              </div>
              <h2>Set a new password</h2>
              <p>
                {branding.welcomeMessage ||
                  `Enter and confirm a new password for your ${companyName} account.`}
              </p>
            </div>

            {success ? (
              <div className="sr-auth-form">
                <div className="sr-auth-notice" role="status">
                  {notice}
                </div>
                <Link href="/login" className="sr-auth-submit" style={{ textDecoration: "none" }}>
                  Go to login <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <form className="sr-auth-form" onSubmit={handleUpdatePassword}>
                <label>
                  New password
                  <div className="sr-auth-input-wrapper">
                    <Lock size={17} />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a new password (8+ characters)"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </label>

                <label>
                  Confirm new password
                  <div className="sr-auth-input-wrapper">
                    <Lock size={17} />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm your new password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </label>

                {error && (
                  <div className="sr-auth-error" role="alert">
                    {error}
                  </div>
                )}

                <button
                  className="sr-auth-submit"
                  type="submit"
                  disabled={loading || brandingLoading}
                >
                  {loading ? "Updating password..." : "Update password"}
                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>
            )}

            <div className="sr-auth-signup">
              Need to sign in?
              <Link href="/login">Back to login</Link>
            </div>

            <div className="sr-auth-terms">
              Reset link expired? <Link href="/forgot-password">Request another</Link>.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
