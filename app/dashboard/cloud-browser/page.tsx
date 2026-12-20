"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./cloud-browser.css";

type BrowserBookmark = {
  id: string;
  workspace_id: string;
  title: string;
  url: string;
  category: string | null;
  created_at: string;
};

const EMPTY_BOOKMARK = { title: "", url: "", category: "General" };

function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export default function CloudBrowserPage() {
  const [bookmarks, setBookmarks] = useState<BrowserBookmark[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_BOOKMARK);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to manage browser bookmarks.");
      }

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;
      if (!workspace) throw new Error("No workspace was found for this account.");
      setWorkspaceId(workspace.id);

      const { data, error: bookmarkError } = await supabase
        .from("browser_bookmarks")
        .select("id,workspace_id,title,url,category,created_at")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false });

      if (bookmarkError) throw bookmarkError;
      setBookmarks((data ?? []) as BrowserBookmark[]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load bookmarks. Confirm the browser_bookmarks table exists."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  const filtered = useMemo(
    () =>
      bookmarks.filter((bookmark) => {
        const query = search.toLowerCase().trim();
        const matchesSearch =
          !query ||
          bookmark.title.toLowerCase().includes(query) ||
          bookmark.url.toLowerCase().includes(query) ||
          (bookmark.category || "").toLowerCase().includes(query);

        return (
          matchesSearch &&
          (category === "all" || bookmark.category === category)
        );
      }),
    [bookmarks, search, category]
  );

  const categories = useMemo(
    () => [
      "all",
      ...Array.from(
        new Set(bookmarks.map((bookmark) => bookmark.category || "General"))
      ),
    ],
    [bookmarks]
  );

  async function addBookmark(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceId) return;

    const url = normalizeUrl(form.url);

    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Only HTTP and HTTPS links are supported.");
      }
    } catch {
      setError("Enter a valid website URL.");
      return;
    }

    if (!form.title.trim()) {
      setError("Enter a bookmark title.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: insertError } = await supabase
        .from("browser_bookmarks")
        .insert({
          workspace_id: workspaceId,
          title: form.title.trim(),
          url,
          category: form.category.trim() || "General",
        });

      if (insertError) throw insertError;

      setNotice("Bookmark saved.");
      setForm(EMPTY_BOOKMARK);
      setShowForm(false);
      await loadBookmarks();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save bookmark.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteBookmark(bookmark: BrowserBookmark) {
    if (!window.confirm(`Remove bookmark "${bookmark.title}"?`)) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: deleteError } = await supabase
        .from("browser_bookmarks")
        .delete()
        .eq("id", bookmark.id)
        .eq("workspace_id", workspaceId);

      if (deleteError) throw deleteError;

      setNotice("Bookmark removed.");
      await loadBookmarks();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to remove bookmark.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="sr-cloud-browser-page">
      <header className="sr-cloud-browser-header">
        <div>
          <div className="sr-cloud-browser-breadcrumb">
            Dashboard <span>/ Cloud Browser</span>
          </div>
          <h1>Cloud Browser</h1>
          <p>
            Keep useful web resources and business links organized for your team.
          </p>
        </div>
        <button
          className="sr-cloud-browser-primary"
          type="button"
          onClick={() => setShowForm(true)}
        >
          ＋ Add bookmark
        </button>
      </header>

      <section className="sr-cloud-browser-hero">
        <div className="sr-cloud-browser-hero-icon">☁</div>
        <div>
          <strong>Your web workspace</strong>
          <p>
            This page stores and opens saved links. It is not a remote browser
            session or website automation engine.
          </p>
        </div>
        <span>Link library</span>
      </section>

      {error && <div className="sr-cloud-browser-alert error">{error}</div>}
      {notice && <div className="sr-cloud-browser-alert success">{notice}</div>}

      <section className="sr-cloud-browser-stats">
        <div>
          <span>Saved links</span>
          <strong>{loading ? "—" : bookmarks.length}</strong>
          <small>Workspace bookmarks</small>
        </div>
        <div>
          <span>Categories</span>
          <strong>
            {loading
              ? "—"
              : new Set(bookmarks.map((bookmark) => bookmark.category || "General"))
                  .size}
          </strong>
          <small>Organized collections</small>
        </div>
        <div>
          <span>Recently added</span>
          <strong>
            {loading
              ? "—"
              : bookmarks.filter(
                  (bookmark) =>
                    Date.now() - new Date(bookmark.created_at).getTime() <
                    7 * 86400000
                ).length}
          </strong>
          <small>In the last 7 days</small>
        </div>
      </section>

      <section className="sr-cloud-browser-card">
        <div className="sr-cloud-browser-toolbar">
          <div>
            <h2>Saved websites</h2>
            <p>Search, filter and launch your team’s links.</p>
          </div>
          <div className="sr-cloud-browser-tools">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search saved links…"
              aria-label="Search saved links"
            />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter bookmarks by category"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === "all" ? "All categories" : item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="sr-cloud-browser-empty">Loading bookmarks…</div>
        ) : filtered.length === 0 ? (
          <div className="sr-cloud-browser-empty">
            <strong>No saved links yet</strong>
            <p>Add a website to start building your shared link library.</p>
          </div>
        ) : (
          <div className="sr-cloud-browser-grid">
            {filtered.map((bookmark) => (
              <article className="sr-cloud-browser-link" key={bookmark.id}>
                <div className="sr-cloud-browser-link-top">
                  <div className="sr-cloud-browser-favicon">↗</div>
                  <span>{bookmark.category || "General"}</span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void deleteBookmark(bookmark)}
                    aria-label={`Delete ${bookmark.title}`}
                  >
                    ×
                  </button>
                </div>
                <h3>{bookmark.title}</h3>
                <p className="sr-cloud-browser-url">{bookmark.url}</p>
                <small>
                  Added {new Date(bookmark.created_at).toLocaleDateString()}
                </small>
                <a href={bookmark.url} target="_blank" rel="noopener noreferrer">
                  Open website ↗
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="sr-cloud-browser-note">
        <strong>Need true cloud browsing?</strong>
        <p>
          Remote browser control, page interaction, screenshots and automation
          require a browser execution service and a secure server-side
          integration. This bookmark manager does not perform those actions.
        </p>
      </section>

      {showForm && (
        <div
          className="sr-cloud-browser-overlay"
          onClick={() => setShowForm(false)}
        >
          <form
            className="sr-cloud-browser-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={addBookmark}
          >
            <div className="sr-cloud-browser-modal-head">
              <div>
                <h2>Add bookmark</h2>
                <p>Save a website for quick access.</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <label>Title *</label>
            <input
              required
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              placeholder="e.g. Business dashboard"
            />

            <label>Website URL *</label>
            <input
              required
              type="text"
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              placeholder="https://example.com"
            />

            <label>Category</label>
            <input
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
              placeholder="General, Marketing, CRM…"
            />

            <div className="sr-cloud-browser-modal-actions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save bookmark"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
