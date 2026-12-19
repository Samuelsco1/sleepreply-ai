"use client";

import "./setup.css";

import { FormEvent, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  Globe,
  ImagePlus,
  Palette,
  Sparkles,
  Upload,
} from "lucide-react";

export default function InstallationPage() {
  const [companyName, setCompanyName] = useState("");

  const [companyDescription, setCompanyDescription] =
    useState("AI Sales and Customer Automation");

  const [companyWebsite, setCompanyWebsite] = useState("");

  const [adminEmail, setAdminEmail] = useState("");

  const [welcomeMessage, setWelcomeMessage] = useState(
    "Welcome! Our AI assistant is here to help you."
  );

  const [primaryColor, setPrimaryColor] = useState("#7054F6");

  const [secondaryColor, setSecondaryColor] =
    useState("#5B3EE4");

  const [logo, setLogo] = useState<File | null>(null);

  const [logoPreview, setLogoPreview] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  function handleLogoChange(file: File | null) {
    setLogo(file);

    if (file) {
      setLogoPreview(URL.createObjectURL(file));
    } else {
      setLogoPreview("");
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("companyName", companyName);
      formData.append("companyDescription", companyDescription);
      formData.append("companyWebsite", companyWebsite);
      formData.append("adminEmail", adminEmail);
      formData.append("welcomeMessage", welcomeMessage);

      formData.append("primaryColor", primaryColor);
      formData.append("secondaryColor", secondaryColor);

      if (logo) {
        formData.append("logo", logo);
      }

      const response = await fetch("/api/installation/setup", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Installation failed."
        );
      }

      window.location.href = result.redirectTo || "/login";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="installation-page">
      <div className="installation-background installation-glow-one" />
      <div className="installation-background installation-glow-two" />

      <div className="installation-wrapper">
        <header className="installation-header">
          <div className="installation-brand">
            <div
              className="installation-brand-icon"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              }}
            >
              <Sparkles size={21} />
            </div>

            <div>
              <strong>SleepReply AI</strong>
              <span>Self-hosted installation</span>
            </div>
          </div>

          <div className="installation-status">
            <span />
            First-time setup
          </div>
        </header>

        <section className="installation-intro">
          <div className="installation-eyebrow">
            <Sparkles size={15} />
            WELCOME TO YOUR NEW AI PLATFORM
          </div>

          <h1>
            Make it <span>your own.</span>
          </h1>

          <p>
            Configure your business identity and prepare your
            AI sales assistant for its first launch.
          </p>
        </section>

        <div className="installation-layout">
          <form
            className="installation-form-card"
            onSubmit={handleSubmit}
          >
            <div className="installation-card-heading">
              <div>
                <h2>Business setup</h2>
                <p>Customize your installation.</p>
              </div>

              <div className="installation-step">
                <span>01</span>
                <small>/ 01</small>
              </div>
            </div>

            <div className="installation-form-section">
              <div className="installation-section-title">
                <Building2 size={17} />
                <span>Company identity</span>
              </div>

              <label>
                Company name
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) =>
                    setCompanyName(e.target.value)
                  }
                  placeholder="e.g. Luxe Fashion"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Business description
                <input
                  type="text"
                  value={companyDescription}
                  onChange={(e) =>
                    setCompanyDescription(e.target.value)
                  }
                  placeholder="What does your business do?"
                />
              </label>

              <label>
                Business website
                <div className="installation-input-icon">
                  <Globe size={16} />

                  <input
                    type="url"
                    value={companyWebsite}
                    onChange={(e) =>
                      setCompanyWebsite(e.target.value)
                    }
                    placeholder="https://yourcompany.com"
                  />
                </div>
              </label>

              <label>
                Administrator email
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) =>
                    setAdminEmail(e.target.value)
                  }
                  placeholder="admin@yourcompany.com"
                  required
                />
              </label>
            </div>

            <div className="installation-form-section">
              <div className="installation-section-title">
                <ImagePlus size={17} />
                <span>Company branding</span>
              </div>

              <label className="installation-logo-upload">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) =>
                    handleLogoChange(
                      e.target.files?.[0] || null
                    )
                  }
                />

                <div className="installation-logo-preview">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Company logo preview"
                    />
                  ) : (
                    <Upload size={22} />
                  )}
                </div>

                <div>
                  <strong>
                    {logo ? logo.name : "Upload company logo"}
                  </strong>

                  <span>
                    PNG, JPG, WEBP or SVG. Maximum 2MB.
                  </span>
                </div>

                <div className="installation-upload-button">
                  Browse
                </div>
              </label>

              <div className="installation-color-grid">
                <label>
                  Primary color
                  <div className="installation-color-input">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) =>
                        setPrimaryColor(e.target.value)
                      }
                    />

                    <span>{primaryColor.toUpperCase()}</span>
                  </div>
                </label>

                <label>
                  Secondary color
                  <div className="installation-color-input">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) =>
                        setSecondaryColor(e.target.value)
                      }
                    />

                    <span>{secondaryColor.toUpperCase()}</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="installation-form-section">
              <div className="installation-section-title">
                <Sparkles size={17} />
                <span>Customer welcome message</span>
              </div>

              <label>
                Welcome message
                <textarea
                  value={welcomeMessage}
                  onChange={(e) =>
                    setWelcomeMessage(e.target.value)
                  }
                  rows={3}
                  placeholder="Enter your welcome message"
                />
              </label>
            </div>

            {error && (
              <div className="installation-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="installation-submit"
              disabled={loading}
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              }}
            >
              {loading ? (
                "Saving installation..."
              ) : (
                <>
                  Complete installation
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <p className="installation-footer-note">
              <Check size={14} />
              Your business branding will be saved to this installation.
            </p>
          </form>

          <aside className="installation-preview-card">
            <div className="installation-preview-heading">
              <div>
                <span>LIVE PREVIEW</span>
                <h3>Your business identity</h3>
              </div>

              <Palette size={20} />
            </div>

            <div
              className="installation-preview-window"
              style={{
                borderColor: `${primaryColor}30`,
              }}
            >
              <div className="installation-preview-topbar">
                <div className="installation-preview-dots">
                  <i />
                  <i />
                  <i />
                </div>

                <span>your-business.com</span>
              </div>

              <div className="installation-preview-content">
                <div
                  className="installation-preview-logo"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                  }}
                >
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Preview logo"
                    />
                  ) : (
                    <Sparkles size={23} color="#ffffff" />
                  )}
                </div>

                <h3>
                  {companyName || "Your Company"}
                </h3>

                <p>
                  {companyDescription ||
                    "Your AI-powered business assistant"}
                </p>

                <div
                  className="installation-preview-button"
                  style={{
                    background: primaryColor,
                  }}
                >
                  Get started
                  <ArrowRight size={14} />
                </div>
              </div>
            </div>

            <div className="installation-preview-info">
              <div className="installation-preview-info-icon">
                <Check size={17} />
              </div>

              <div>
                <strong>White-label branding</strong>

                <p>
                  Your business identity will replace the default
                  SleepReply AI branding in supported areas.
                </p>
              </div>
            </div>

            <div className="installation-preview-info">
              <div className="installation-preview-info-icon">
                <Check size={17} />
              </div>

              <div>
                <strong>One installation, your identity</strong>

                <p>
                  Your branding configuration will be stored
                  locally with your installation.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}