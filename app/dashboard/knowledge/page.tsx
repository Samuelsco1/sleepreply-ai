"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Brain,
  Plus,
  Search,
  FileText,
  MessageSquareText,
  HelpCircle,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
  Sparkles,
  BookOpen,
  Power,
  AlertCircle,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./train-ai.css";

type KnowledgeItem = {
  id: string;
  workspace_id: string;
  title: string;
  content: string;
  active: boolean;
  created_at?: string;
};

export default function TrainYourAIPage() {
  const supabase = createSupabaseBrowserClient();

  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadKnowledge();
  }, []);

  async function loadKnowledge() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to manage your AI knowledge.");
      }

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;

      if (!workspace) {
        throw new Error("Your workspace could not be found.");
      }

      setWorkspaceId(workspace.id);

      const { data, error: knowledgeError } = await supabase
        .from("business_knowledge")
        .select("*")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false });

      if (knowledgeError) throw knowledgeError;

      setItems((data || []) as KnowledgeItem[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your AI knowledge."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return items;

    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.content.toLowerCase().includes(term)
    );
  }, [items, search]);

  const activeCount = items.filter((item) => item.active).length;

  function openCreateModal() {
    setEditingItem(null);
    setTitle("");
    setContent("");
    setError("");
    setModalOpen(true);
  }

  function openEditModal(item: KnowledgeItem) {
    setEditingItem(item);
    setTitle(item.title);
    setContent(item.content);
    setError("");
    setModalOpen(true);
  }

  async function saveKnowledge() {
    if (!title.trim() || !content.trim()) {
      setError("Please enter both a title and knowledge content.");
      return;
    }

    if (!workspaceId) {
      setError("Workspace not found. Please refresh the page.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingItem) {
        const { data, error: updateError } = await supabase
          .from("business_knowledge")
          .update({
            title: title.trim(),
            content: content.trim(),
          })
          .eq("id", editingItem.id)
          .eq("workspace_id", workspaceId)
          .select()
          .single();

        if (updateError) throw updateError;

        setItems((current) =>
          current.map((item) =>
            item.id === editingItem.id
              ? (data as KnowledgeItem)
              : item
          )
        );

        setSuccess("Knowledge updated successfully.");
      } else {
        const { data, error: insertError } = await supabase
          .from("business_knowledge")
          .insert({
            workspace_id: workspaceId,
            title: title.trim(),
            content: content.trim(),
            active: true,
          })
          .select()
          .single();

        if (insertError) throw insertError;

        setItems((current) => [data as KnowledgeItem, ...current]);

        setSuccess("Knowledge added successfully.");
      }

      setModalOpen(false);
      setTitle("");
      setContent("");
      setEditingItem(null);

      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save knowledge."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: KnowledgeItem) {
    try {
      const { error: updateError } = await supabase
        .from("business_knowledge")
        .update({ active: !item.active })
        .eq("id", item.id)
        .eq("workspace_id", workspaceId);

      if (updateError) throw updateError;

      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, active: !entry.active }
            : entry
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update knowledge status."
      );
    }
  }

  async function deleteKnowledge(item: KnowledgeItem) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.title}"?`
    );

    if (!confirmed) return;

    try {
      const { error: deleteError } = await supabase
        .from("business_knowledge")
        .delete()
        .eq("id", item.id)
        .eq("workspace_id", workspaceId);

      if (deleteError) throw deleteError;

      setItems((current) =>
        current.filter((entry) => entry.id !== item.id)
      );

      setSuccess("Knowledge deleted successfully.");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete knowledge."
      );
    }
  }

  return (
    <div className="sr-train-ai min-h-screen bg-[#f8f9fc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
              <span>AI Automation</span>
              <span>/</span>
              <span className="font-medium text-gray-800">
                Train Your AI
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Train Your AI
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-gray-500 sm:text-base">
              Teach SleepReply AI about your business so it can answer
              customer questions accurately and naturally.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7657e8] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-100 transition hover:bg-[#6444d6]"
          >
            <Plus size={18} />
            Add Knowledge
          </button>
        </div>

        {/* Success */}
        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            <Check size={18} />
            {success}
          </div>
        )}

        {/* Error */}
        {error && !modalOpen && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <Brain size={22} />
            </div>

            <p className="text-sm text-gray-500">Total Knowledge</p>

            <h3 className="mt-1 text-3xl font-bold text-gray-900">
              {items.length}
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              Business information saved
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <Sparkles size={22} />
            </div>

            <p className="text-sm text-gray-500">Active Knowledge</p>

            <h3 className="mt-1 text-3xl font-bold text-gray-900">
              {activeCount}
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              Available for AI responses
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <BookOpen size={22} />
            </div>

            <p className="text-sm text-gray-500">Knowledge Coverage</p>

            <h3 className="mt-1 text-3xl font-bold text-gray-900">
              {items.length > 0
                ? Math.round((activeCount / items.length) * 100)
                : 0}
              %
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              Active information coverage
            </p>
          </div>
        </div>

        {/* AI Training Tips */}
        <div className="mb-8 rounded-2xl border border-purple-100 bg-gradient-to-r from-purple-50 to-indigo-50 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600 shadow-sm">
              <Sparkles size={24} />
            </div>

            <div>
              <h3 className="font-semibold text-gray-900">
                Make your AI smarter
              </h3>

              <p className="mt-1 text-sm leading-6 text-gray-600">
                Add accurate information about your services, pricing,
                delivery, opening hours, FAQs and company policies.
                Your AI can use active knowledge entries when generating
                customer replies.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  "Business FAQs",
                  "Products & Services",
                  "Pricing & Policies",
                  "Opening Hours",
                ].map((tip) => (
                  <span
                    key={tip}
                    className="rounded-full border border-purple-100 bg-white px-3 py-1.5 text-xs font-medium text-purple-700"
                  >
                    {tip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Your Knowledge Base
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Manage the information your AI can use.
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your knowledge..."
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-purple-400 focus:ring-4 focus:ring-purple-50"
            />
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white">
            <Loader2 className="mb-3 animate-spin text-purple-600" size={30} />
            <p className="text-sm text-gray-500">
              Loading your knowledge base...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
              {search ? <Search size={28} /> : <Brain size={30} />}
            </div>

            <h3 className="text-lg font-semibold text-gray-900">
              {search
                ? "No matching knowledge found"
                : "Your AI knowledge base is empty"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              {search
                ? "Try another search term."
                : "Start training your AI by adding information about your business, products, services and customer FAQs."}
            </p>

            {!search && (
              <button
                onClick={openCreateModal}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#7657e8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#6444d6]"
              >
                <Plus size={18} />
                Add Your First Knowledge
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:border-purple-100 hover:shadow-md sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                      <FileText size={21} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-gray-900">
                        {item.title}
                      </h3>

                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            item.active
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {item.active ? "Active" : "Disabled"}
                        </span>

                        {item.created_at && (
                          <span className="text-xs text-gray-400">
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit knowledge"
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-purple-50 hover:text-purple-600"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => deleteKnowledge(item)}
                      title="Delete knowledge"
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                  {item.content.length > 350
                    ? `${item.content.slice(0, 350)}...`
                    : item.content}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="flex items-center gap-2 text-xs text-gray-400">
                    <MessageSquareText size={15} />
                    AI Business Knowledge
                  </span>

                  <button
                    onClick={() => toggleActive(item)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                      item.active
                        ? "bg-green-50 text-green-700 hover:bg-green-100"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    <Power size={14} />
                    {item.active ? "Disable" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {editingItem ? "Edit Knowledge" : "Add New Knowledge"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Add accurate information for your AI assistant.
                  </p>
                </div>

                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-5 px-6 py-6">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle size={17} />
                    {error}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Knowledge Title
                  </label>

                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Delivery Policy, Business Hours, Pricing"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-purple-400 focus:ring-4 focus:ring-purple-50"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Knowledge Content
                  </label>

                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={8}
                    placeholder="Enter detailed and accurate information about your business..."
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-purple-400 focus:ring-4 focus:ring-purple-50"
                  />

                  <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                    <span>
                      Write clearly so your AI can understand the information.
                    </span>

                    <span>{content.length} characters</span>
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 p-4">
                  <div className="flex items-start gap-2">
                    <HelpCircle
                      size={18}
                      className="mt-0.5 shrink-0 text-amber-600"
                    />

                    <p className="text-xs leading-5 text-amber-800">
                      Only add verified business information. Your AI should
                      never guess prices, availability, delivery promises or
                      company policies that you have not confirmed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
                >
                  Cancel
                </button>

                <button
                  onClick={saveKnowledge}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7657e8] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6444d6] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={17} />
                      {editingItem ? "Save Changes" : "Save Knowledge"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}