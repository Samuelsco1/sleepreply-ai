"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useBranding } from "@/lib/installation/use-branding";

export default function SignupPage() {
  const router = useRouter();
  const { branding, loading: brandingLoading } = useBranding();
  const companyName = branding.companyName || "SleepReply AI";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      setError("Please complete all fields.");
      return;
    }

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signupError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName, name: cleanName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (signupError) throw signupError;

      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      setNotice(
        "Account created. Check your email and confirm your address, then sign in to continue."
      );
      setLoading(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account. Please try again."
      );
      setLoading(false);
    }
  }

  function BrandLogo({ mobile = false }: { mobile?: boolean }) {
    return (
      <Link href="/" className="sr-auth-logo" aria-label={`${companyName} home`}>
        <div className="sr-auth-logo-icon">
          {branding.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={`${companyName} logo`}
              style={{ width: mobile ? 27 : 28, height: mobile ? 27 : 28, objectFit: "contain" }}
            />
          ) : (
            <MessageSquare size={mobile ? 21 : 22} />
          )}
          <span />
        </div>
        <span>{companyName}</span>
      </Link>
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
          <BrandLogo />

          <div className="sr-auth-left-content">
            <div className="sr-auth-badge">✦ YOUR BUSINESS. YOUR AI ASSISTANT.</div>
            <h1>
              Start smarter.
              <span> Grow faster.</span>
            </h1>
            <p>
              Create your {companyName} workspace and start exploring a smarter
              way to manage customer conversations.
            </p>

            <div className="sr-auth-feature-list">
              <div>
                <div className="sr-auth-feature-icon">✦</div>
                <section>
                  <strong>AI-powered replies</strong>
                  <span>Prepare helpful customer responses in seconds.</span>
                </section>
              </div>
              <div>
                <div className="sr-auth-feature-icon">◉</div>
                <section>
                  <strong>One smart inbox</strong>
                  <span>Organize your customer conversations.</span>
                </section>
              </div>
              <div>
                <div className="sr-auth-feature-icon">⌁</div>
                <section>
                  <strong>Sleep Mode</strong>
                  <span>Keep customer conversations moving while away.</span>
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
              <BrandLogo mobile />
            </div>

            <div className="sr-auth-form-heading">
              <div className="sr-auth-welcome-icon">✦</div>
              <h2>Create your account</h2>
              <p>
                {branding.welcomeMessage ||
                  `Get started with your ${companyName} AI customer assistant today.`}
              </p>
            </div>

            <form className="sr-auth-form" onSubmit={handleSignup}>
              <label>
                Your name
                <div className="sr-auth-input-wrapper">
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              </label>

              <label>
                Email address
                <div className="sr-auth-input-wrapper">
                  <input
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </label>

              <label>
                Password
                <div className="sr-auth-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password (8+ characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                {loading ? "Creating your account..." : "Create free account"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="sr-auth-signup">
              Already have an account?
              <Link href="/login">
                Log in <ArrowRight size={14} />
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
