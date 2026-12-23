"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Brain, Plus, Search, FileText, MessageSquareText, HelpCircle,
  Pencil, Trash2, X, Check, Loader2, Sparkles, BookOpen,
  Power, AlertCircle, Database, CircleCheck, ChevronRight, ShoppingBag, KeyRound, FlaskConical, RefreshCw, Bot, Settings2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import "./knowledge.css";
type KnowledgeItem = {
  id: string;
  workspace_id: string;
  title: string;
  content: string;
  active: boolean;
  created_at?: string;
};
export default function KnowledgePage() {
  const supabase = useMemo(() => createClient(), []);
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
  const [productSyncing, setProductSyncing] = useState(false);
  const [products, setProducts] = useState<Array<{id:string; name:string; description?:string; price?:number; category?:string; active?:boolean}>>([]);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [productError, setProductError] = useState("");
  const [provider, setProvider] = useState("gemini");
  const [model, setModel] = useState("gemini-2.0-flash");
  const [apiKey, setApiKey] = useState("");
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [providerStatus, setProviderStatus] = useState("");
  const [testQuestion, setTestQuestion] = useState("");
  const [testAnswer, setTestAnswer] = useState("");
  const [testing, setTesting] = useState(false);
  const [activePanel, setActivePanel] = useState<"library"|"products"|"provider"|"playground">("library");
  const loadKnowledge = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Please sign in to manage your AI knowledge.");
      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces").select("id").eq("owner_id", authData.user.id).maybeSingle();
      if (workspaceError) throw workspaceError;
      if (!workspace) throw new Error("Your workspace could not be found.");
      setWorkspaceId(workspace.id);
      const { data, error: knowledgeError } = await supabase
        .from("business_knowledge").select("*").eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false });
      if (knowledgeError) throw knowledgeError;
      setItems((data || []) as KnowledgeItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your knowledge base.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);
  useEffect(() => { void loadKnowledge(); }, [loadKnowledge]);

  // Product import uses the workspace-scoped Supabase products table.
  // Adjust selected columns if your actual schema uses different field names.
  const loadProducts = useCallback(async () => {
    setProductError("");
    if (!workspaceId) return;
    try {
      const { data, error: queryError } = await supabase.from("products")
        .select("id,name,description,price,category,active")
        .eq("workspace_id", workspaceId).order("name");
      if (queryError) throw queryError;
      setProducts((data || []) as typeof products);
    } catch (err) {
      setProductError(err instanceof Error ? err.message : "Could not load products. Check your products table and column names.");
    }
  }, [supabase, workspaceId]);

  useEffect(() => { if (workspaceId) void loadProducts(); }, [workspaceId, loadProducts]);

  async function importSelectedProducts() {
    if (!workspaceId || !selectedProducts.length) return;
    setProductSyncing(true); setProductError(""); setError("");
    try {
      const chosen = products.filter(product => selectedProducts.includes(product.id));
      const rows = chosen.map(product => ({
        workspace_id: workspaceId,
        title: `Product: ${product.name}`,
        content: [
          `Product name: ${product.name}`,
          product.category ? `Category: ${product.category}` : "",
          product.price != null ? `Price: ${product.price}` : "",
          product.description ? `Description: ${product.description}` : "",
          product.active != null ? `Active/available flag: ${product.active}` : "",
          "Use only this saved product information. If a detail is missing, tell the customer you need to confirm it."
        ].filter(Boolean).join("\\n"),
        active: true
      }));
      for (const row of rows) {
        const { error: insertError } = await supabase.from("business_knowledge").insert(row);
        if (insertError) throw insertError;
      }
      setSuccess(`${rows.length} product(s) imported into AI knowledge.`);
      setSelectedProducts([]); await loadKnowledge();
      window.setTimeout(() => setSuccess(""), 3500);
    } catch (err) {
      setProductError(err instanceof Error ? err.message : "Product import failed.");
    } finally { setProductSyncing(false); }
  }

  async function saveProviderSettings() {
    // Secure storage should be handled by a server API, never by a public client table.
    setProviderStatus("API-key saving needs a secure server endpoint. Do not store secret keys in client-side Supabase tables or NEXT_PUBLIC variables.");
  }

  async function runKnowledgeTest() {
    if (!testQuestion.trim()) return;
    setTesting(true); setTestAnswer("");
    try {
      const activeKnowledge = items.filter(item => item.active)
        .map(item => `${item.title}:\\n${item.content}`).join("\\n\\n");
      setTestAnswer(`Preview context prepared from ${items.filter(item => item.active).length} active knowledge entries. To generate a live model answer, connect a secured server-side LLM endpoint.\\n\\nRelevant knowledge context:\\n${activeKnowledge.slice(0,4000) || "No active knowledge entries yet."}`);
    } finally { setTesting(false); }
  }
  const filteredItems = useMemo(() => {
    const term = search.toLowerCase().trim();
    return term ? items.filter(item =>
      item.title.toLowerCase().includes(term) || item.content.toLowerCase().includes(term)
    ) : items;
  }, [items, search]);
  const activeCount = items.filter(item => item.active).length;
  function openCreateModal() {
    setEditingItem(null); setTitle(""); setContent(""); setError(""); setModalOpen(true);
  }
  function openEditModal(item: KnowledgeItem) {
    setEditingItem(item); setTitle(item.title); setContent(item.content); setError(""); setModalOpen(true);
  }
  async function saveKnowledge() {
    if (!title.trim() || !content.trim()) { setError("Please enter both a title and knowledge content."); return; }
    if (!workspaceId) { setError("Workspace not found. Please refresh the page."); return; }
    setSaving(true); setError("");
    try {
      if (editingItem) {
        const { data, error: updateError } = await supabase.from("business_knowledge")
          .update({ title: title.trim(), content: content.trim() })
          .eq("id", editingItem.id).eq("workspace_id", workspaceId).select().single();
        if (updateError) throw updateError;
        setItems(current => current.map(item => item.id === editingItem.id ? data as KnowledgeItem : item));
        setSuccess("Knowledge updated successfully.");
      } else {
        const { data, error: insertError } = await supabase.from("business_knowledge")
          .insert({ workspace_id: workspaceId, title: title.trim(), content: content.trim(), active: true })
          .select().single();
        if (insertError) throw insertError;
        setItems(current => [data as KnowledgeItem, ...current]);
        setSuccess("Knowledge added successfully.");
      }
      setModalOpen(false); setTitle(""); setContent(""); setEditingItem(null);
      window.setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save knowledge.");
    } finally { setSaving(false); }
  }
  async function toggleActive(item: KnowledgeItem) {
    setError("");
    try {
      const { error: updateError } = await supabase.from("business_knowledge")
        .update({ active: !item.active }).eq("id", item.id).eq("workspace_id", workspaceId);
      if (updateError) throw updateError;
      setItems(current => current.map(entry => entry.id === item.id ? { ...entry, active: !item.active } : entry));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update knowledge status.");
    }
  }
  async function deleteKnowledge(item: KnowledgeItem) {
    if (!window.confirm(`Are you sure you want to delete "${item.title}"?`)) return;
    try {
      const { error: deleteError } = await supabase.from("business_knowledge")
        .delete().eq("id", item.id).eq("workspace_id", workspaceId);
      if (deleteError) throw deleteError;
      setItems(current => current.filter(entry => entry.id !== item.id));
      setSuccess("Knowledge deleted successfully.");
      window.setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete knowledge.");
    }
  }
  return (
    <main className="sr-knowledge">
      <div className="sr-knowledge-inner">
        <header className="sr-knowledge-header">
          <div>
            <div className="sr-knowledge-breadcrumb"><span>AI Workspace</span><ChevronRight size={14}/><strong>Knowledge Base</strong></div>
            <div className="sr-knowledge-heading-row"><div className="sr-knowledge-heading-icon"><Brain size={25}/></div><h1>Knowledge Base</h1></div>
            <p className="sr-knowledge-subtitle">Teach your AI about your business so it can answer customer questions with confidence.</p>
          </div>
          <button className="sr-knowledge-primary" onClick={openCreateModal}><Plus size={18}/> Add Knowledge</button>
        </header>
        {success && <div className="sr-knowledge-message success"><CircleCheck size={18}/>{success}</div>}
        {error && !modalOpen && <div className="sr-knowledge-message error"><AlertCircle size={18}/>{error}</div>}
        <nav className="sr-knowledge-advanced-nav">
          <button className={activePanel==="library"?"active":""} onClick={()=>setActivePanel("library")}><BookOpen size={16}/> Knowledge Library</button>
          <button className={activePanel==="products"?"active":""} onClick={()=>setActivePanel("products")}><ShoppingBag size={16}/> Product Learning</button>
          <button className={activePanel==="provider"?"active":""} onClick={()=>setActivePanel("provider")}><KeyRound size={16}/> LLM Provider</button>
          <button className={activePanel==="playground"?"active":""} onClick={()=>setActivePanel("playground")}><FlaskConical size={16}/> AI Test Playground</button>
        </nav>

        {activePanel==="products" && <section className="sr-knowledge-library sr-knowledge-advanced-panel">
          <div className="sr-knowledge-library-head"><div><h2><ShoppingBag size={20}/> Learn from your products</h2><p>Select products to import their saved details into your AI knowledge base.</p></div><button className="sr-knowledge-primary" onClick={()=>void loadProducts()}><RefreshCw size={16}/> Refresh products</button></div>
          {productError && <div className="sr-knowledge-message error"><AlertCircle size={17}/>{productError}</div>}
          {products.length===0 ? <div className="sr-knowledge-empty"><ShoppingBag size={26}/><h3>No products loaded</h3><p>This uses a workspace-scoped Supabase <code>products</code> table. Your schema may need matching field names.</p></div> :
          <><div className="sr-knowledge-product-list">{products.map(p=><label className="sr-knowledge-product-row" key={p.id}><input type="checkbox" checked={selectedProducts.includes(p.id)} onChange={e=>setSelectedProducts(current=>e.target.checked?[...current,p.id]:current.filter(id=>id!==p.id))}/><span><strong>{p.name}</strong><small>{p.category||"Uncategorized"} {p.price!=null?` • ${p.price}`:""}</small><p>{p.description||"No product description saved."}</p></span></label>)}</div><button className="sr-knowledge-primary" disabled={!selectedProducts.length||productSyncing} onClick={()=>void importSelectedProducts()}>{productSyncing?<Loader2 size={16}/>:<Sparkles size={16}/>} Import selected products into AI knowledge</button></>}
          <p className="sr-knowledge-note">This imports a snapshot. For automatic syncing whenever products change, add a database trigger or server-side sync job.</p>
        </section>}

        {activePanel==="provider" && <section className="sr-knowledge-library sr-knowledge-advanced-panel">
          <div className="sr-knowledge-library-head"><div><h2><Bot size={20}/> Bring your own LLM API key</h2><p>Configure a provider/model for your AI assistant. Free-tier availability and limits depend on provider.</p></div></div>
          <div className="sr-knowledge-provider-form"><label>Provider<select value={provider} onChange={e=>setProvider(e.target.value)}><option value="gemini">Google Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option><option value="openai">OpenAI</option><option value="custom">OpenAI-compatible custom endpoint</option></select></label><label>Model<input value={model} onChange={e=>setModel(e.target.value)} placeholder="Model ID"/></label><label>API key<input type={apiKeyVisible?"text":"password"} value={apiKey} onChange={e=>setApiKey(e.target.value)} placeholder="Paste your provider API key"/></label><button type="button" onClick={()=>setApiKeyVisible(v=>!v)}>{apiKeyVisible?"Hide key":"Show key"}</button><button className="sr-knowledge-primary" onClick={()=>void saveProviderSettings()}><Settings2 size={16}/> Save provider configuration</button></div>
          {providerStatus && <div className="sr-knowledge-message">{providerStatus}</div>}
          <div className="sr-knowledge-warning"><KeyRound size={17}/><p>Security note: this UI does not persist your key yet. A secure server route should encrypt/store it and call the LLM server-side. Never expose keys in NEXT_PUBLIC environment variables or browser code.</p></div>
        </section>}

        {activePanel==="playground" && <section className="sr-knowledge-library sr-knowledge-advanced-panel">
          <div className="sr-knowledge-library-head"><div><h2><FlaskConical size={20}/> Test your AI knowledge</h2><p>Preview the active knowledge context and identify missing details before connecting a live model.</p></div></div>
          <label className="sr-knowledge-test-question">Ask a question<input value={testQuestion} onChange={e=>setTestQuestion(e.target.value)} placeholder="e.g. What is the price and delivery time for this product?"/></label><button className="sr-knowledge-primary" disabled={testing||!testQuestion.trim()} onClick={()=>void runKnowledgeTest()}>{testing?<Loader2 size={16}/>:<Sparkles size={16}/>} Test knowledge context</button>{testAnswer&&<pre className="sr-knowledge-test-answer">{testAnswer}</pre>}
        </section>}

        {activePanel==="library" && <>
        <section className="sr-knowledge-stats">
          <article className="sr-knowledge-stat"><div className="knowledge-stat-icon purple"><Database size={20}/></div><div><span>Total knowledge</span><strong>{items.length}</strong><small>Saved business information</small></div></article>
          <article className="sr-knowledge-stat"><div className="knowledge-stat-icon green"><Sparkles size={20}/></div><div><span>Active entries</span><strong>{activeCount}</strong><small>Available to AI responses</small></div></article>
          <article className="sr-knowledge-stat"><div className="knowledge-stat-icon blue"><BookOpen size={20}/></div><div><span>Knowledge coverage</span><strong>{items.length ? Math.round(activeCount / items.length * 100) : 0}<em>%</em></strong><small>Active knowledge percentage</small></div></article>
        </section>
        <section className="sr-knowledge-tip">
          <div className="sr-knowledge-tip-icon"><Sparkles size={22}/></div>
          <div className="sr-knowledge-tip-copy"><h2>Give your AI the right answers</h2><p>Add verified details about your services, prices, delivery, opening hours, FAQs and company policies. Active entries can be used as context for customer replies.</p><div className="sr-knowledge-tags"><span>FAQs</span><span>Products & services</span><span>Pricing</span><span>Business policies</span></div></div>
        </section>
        <section className="sr-knowledge-library">
          <div className="sr-knowledge-library-head"><div><h2>Your knowledge</h2><p>Manage the information your assistant can reference.</p></div><label className="sr-knowledge-search"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search knowledge..." /></label></div>
          {loading ? <div className="sr-knowledge-empty"><Loader2 className="knowledge-spin" size={28}/><p>Loading knowledge base…</p></div>
          : filteredItems.length === 0 ? <div className="sr-knowledge-empty"><div className="knowledge-empty-icon">{search ? <Search size={26}/> : <Brain size={28}/>}</div><h3>{search ? "No matching knowledge" : "Your knowledge base is empty"}</h3><p>{search ? "Try a different search phrase." : "Add your business details, product information, policies or frequently asked questions to help your AI reply accurately."}</p>{!search && <button className="sr-knowledge-primary" onClick={openCreateModal}><Plus size={17}/> Add your first entry</button>}</div>
          : <div className="sr-knowledge-grid">{filteredItems.map(item => <article className="sr-knowledge-card" key={item.id}>
            <div className="sr-knowledge-card-top"><div className="sr-knowledge-file-icon"><FileText size={20}/></div><div className="sr-knowledge-card-title"><h3>{item.title}</h3><div className="sr-knowledge-card-meta"><span className={item.active ? "knowledge-active" : "knowledge-disabled"}><i/>{item.active ? "Active" : "Disabled"}</span>{item.created_at && <time>{new Date(item.created_at).toLocaleDateString()}</time>}</div></div><div className="sr-knowledge-card-actions"><button onClick={() => openEditModal(item)} title="Edit"><Pencil size={16}/></button><button className="delete" onClick={() => void deleteKnowledge(item)} title="Delete"><Trash2 size={16}/></button></div></div>
            <p className="sr-knowledge-card-content">{item.content.length > 350 ? `${item.content.slice(0,350)}…` : item.content}</p>
            <footer><span><MessageSquareText size={14}/> AI knowledge source</span><button className={item.active ? "knowledge-disable-btn" : "knowledge-enable-btn"} onClick={() => void toggleActive(item)}><Power size={14}/>{item.active ? "Disable" : "Activate"}</button></footer>
          </article>)}</div>}
        </section>
        </>}
      </div>
      {modalOpen && <div className="sr-knowledge-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false); }}><section className="sr-knowledge-modal" role="dialog" aria-modal="true" aria-labelledby="knowledge-modal-title">
        <header><div><span className="sr-knowledge-modal-kicker"><Sparkles size={14}/> BUSINESS KNOWLEDGE</span><h2 id="knowledge-modal-title">{editingItem ? "Edit knowledge" : "Add knowledge"}</h2><p>Provide a clear, accurate source for your AI assistant.</p></div><button onClick={() => setModalOpen(false)} aria-label="Close"><X size={20}/></button></header>
        <div className="sr-knowledge-modal-body">{error && <div className="sr-knowledge-message error"><AlertCircle size={17}/>{error}</div>}<label>Entry title<input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Delivery policy, opening hours, pricing"/></label><label>Knowledge content<textarea rows={8} value={content} onChange={e => setContent(e.target.value)} placeholder="Write the business information in a clear and detailed way…"/></label><div className="sr-knowledge-char-count"><span>Use confirmed facts only. AI should not guess details.</span><strong>{content.length} characters</strong></div><div className="sr-knowledge-warning"><HelpCircle size={17}/><p>Do not include unverified prices, stock availability, payment confirmations, delivery promises or policies.</p></div></div>
        <footer><button className="sr-knowledge-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="sr-knowledge-primary" onClick={() => void saveKnowledge()} disabled={saving}>{saving ? <Loader2 className="knowledge-spin" size={17}/> : <Check size={17}/>} {saving ? "Saving…" : editingItem ? "Save changes" : "Save knowledge"}</button></footer>
      </section></div>}
    </main>
  );
}
