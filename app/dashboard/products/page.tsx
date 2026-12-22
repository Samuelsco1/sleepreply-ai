"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./products.css";

type Product = {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  category: string | null;
  image_url: string | null;
  status: "active" | "draft" | "archived";
  created_at: string;
};

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  currency: "USD",
  category: "",
  image_url: "",
  status: "active" as Product["status"],
};

function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Product["status"]>("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in to manage products.");

      const { data: workspaces, error: workspaceError } = await supabase
        .from("workspaces").select("id").eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1);
      if (workspaceError) throw workspaceError;
      const workspace = workspaces?.[0];
      if (!workspace) throw new Error("No workspace was found for this account.");
      setWorkspaceId(workspace.id);

      const { data, error: productsError } = await supabase
        .from("products")
        .select("id,workspace_id,name,description,price,currency,category,image_url,status,created_at")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false });
      if (productsError) throw productsError;
      setProducts((data ?? []) as Product[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const filtered = useMemo(() => products.filter((product) => {
    const term = search.toLowerCase().trim();
    const matches = !term || product.name.toLowerCase().includes(term) ||
      (product.description || "").toLowerCase().includes(term) ||
      (product.category || "").toLowerCase().includes(term);
    return matches && (filter === "all" || product.status === filter);
  }), [products, search, filter]);

  const activeCount = products.filter((p) => p.status === "active").length;
  const draftCount = products.filter((p) => p.status === "draft").length;
  const activeProducts = products.filter((p) => p.status === "active");
  const activeCurrencies = new Set(activeProducts.map((p) => p.currency || "USD"));
  const totalValue = activeCurrencies.size <= 1
    ? activeProducts.reduce((sum, p) => sum + Number(p.price || 0), 0)
    : null;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      currency: product.currency || "USD",
      category: product.category || "",
      image_url: product.image_url || "",
      status: product.status,
    });
    setShowForm(true);
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    if (!workspaceId) { setError("Workspace is not ready. Refresh the page and try again."); return; }
    const price = Number(form.price);
    if (!form.name.trim()) { setError("Enter a product or offer name."); return; }
    if (form.price.trim() === "" || !Number.isFinite(price) || price < 0) { setError("Enter a valid non-negative price."); return; }

    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const payload = {
        workspace_id: workspaceId,
        name: form.name.trim(),
        description: form.description.trim() || null,
        price,
        currency: form.currency,
        category: form.category.trim() || null,
        image_url: form.image_url.trim() || null,
        status: form.status,
        updated_at: new Date().toISOString(),
      };
      if (editing) {
        const { data, error: updateError } = await supabase.from("products")
          .update(payload).eq("id", editing.id).eq("workspace_id", workspaceId).select("id");
        if (updateError) throw updateError;
        if (!data?.length) throw new Error("Product was not updated. It may have been deleted or access may be restricted.");
      } else {
        const { error: insertError } = await supabase.from("products").insert(payload);
        if (insertError) throw insertError;
      }
      setShowForm(false);
      await loadProducts();
      setNotice(editing ? "Product updated." : "Product created.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save product. Check that your products table has the expected fields.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(product: Product, status: Product["status"]) {
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: updateError } = await supabase.from("products")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", product.id).eq("workspace_id", workspaceId).select("id");
      if (updateError) throw updateError;
      if (!data?.length) throw new Error("Product status was not changed. It may have been deleted or access may be restricted.");
      await loadProducts();
      setNotice(`${product.name} moved to ${status}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update product status.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.name}" from your product catalogue?`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: deleteError } = await supabase.from("products")
        .delete().eq("id", product.id).eq("workspace_id", workspaceId).select("id");
      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error("Product was not deleted. It may already be gone or access may be restricted.");
      await loadProducts();
      setNotice(`${product.name} deleted.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="sr-products-page">
      <header className="sr-products-header">
        <div><div className="sr-products-breadcrumb">Dashboard <span>/ Products &amp; Offers</span></div>
          <h1>Products &amp; Offers</h1>
          <p>Manage your catalogue, prices and offers so your AI assistant can help customers find the right option.</p>
        </div>
        <button className="sr-products-primary" onClick={openCreate} disabled={loading || saving}>＋ Add product</button>
      </header>

      {error && <div className="sr-products-alert error">{error}</div>}
      {notice && <div className="sr-products-alert success">{notice}</div>}

      <section className="sr-products-stats">
        <div><span>Catalogue items</span><strong>{loading ? "—" : products.length}</strong><small>All products and offers</small></div>
        <div><span>Active items</span><strong>{loading ? "—" : activeCount}</strong><small>Available to customers</small></div>
        <div><span>Draft items</span><strong>{loading ? "—" : draftCount}</strong><small>Not currently published</small></div>
        <div><span>Active catalogue value</span><strong>{loading ? "—" : totalValue === null ? "Multiple currencies" : money(totalValue, activeProducts[0]?.currency || "USD")}</strong><small>{totalValue === null ? "Values shown separately by item currency" : "Sum of active item prices"}</small></div>
      </section>

      <section className="sr-products-card">
        <div className="sr-products-toolbar"><div><h2>Your catalogue</h2><p>Products, services and offers for your workspace.</p></div>
          <div className="sr-products-tools"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, description or category…" />
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}><option value="all">All status</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
          </div>
        </div>

        {loading ? <div className="sr-products-empty">Loading catalogue…</div> : filtered.length === 0 ? <div className="sr-products-empty"><strong>No products found</strong><p>Add your first item or adjust the search filter.</p></div> : (
          <div className="sr-products-table-wrap"><table><thead><tr><th>PRODUCT / OFFER</th><th>CATEGORY</th><th>PRICE</th><th>STATUS</th><th>ADDED</th><th>ACTIONS</th></tr></thead><tbody>
            {filtered.map((product) => <tr key={product.id}>
              <td><div className="sr-products-name"><div className="sr-products-thumb">{product.image_url ? <img src={product.image_url} alt="" /> : "▧"}</div><div><strong>{product.name}</strong><small>{product.description || "No description added"}</small></div></div></td>
              <td>{product.category || "—"}</td><td><strong>{money(Number(product.price), product.currency || "USD")}</strong></td>
              <td><span className={`sr-products-badge ${product.status}`}>{product.status}</span></td><td>{new Date(product.created_at).toLocaleDateString()}</td>
              <td><div className="sr-products-actions"><button onClick={() => openEdit(product)}>Edit</button><button onClick={() => updateStatus(product, product.status === "active" ? "archived" : "active")} disabled={saving}>{product.status === "active" ? "Archive" : "Activate"}</button><button className="danger" onClick={() => deleteProduct(product)} disabled={saving}>Delete</button></div></td>
            </tr>)}
          </tbody></table></div>
        )}
      </section>

      {showForm && <div className="sr-products-overlay" onClick={() => !saving && setShowForm(false)}><form className="sr-products-modal" onClick={(e) => e.stopPropagation()} onSubmit={saveProduct}>
        <div className="sr-products-modal-heading"><div><h2>{editing ? "Edit product" : "Add product or offer"}</h2><p>Keep details accurate so your team and AI can use them.</p></div><button type="button" onClick={() => !saving && setShowForm(false)} disabled={saving} aria-label="Close product form">×</button></div>
        <label>Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product, service or offer name" />
        <label>Description</label><textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Features, benefits, eligibility or terms…" />
        <div className="sr-products-form-row"><div><label>Price *</label><input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div><div><label>Currency</label><select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}><option>USD</option><option>NGN</option><option>EUR</option><option>GBP</option><option>CAD</option></select></div></div>
        <label>Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Services, Packages, Accessories" />
        <label>Image URL (optional)</label><input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://…" />
        <label>Status</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Product["status"] })}><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
        <div className="sr-products-modal-actions"><button type="button" onClick={() => !saving && setShowForm(false)} disabled={saving}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save product" : "Create product"}</button></div>
      </form></div>}
    </main>
  );
}
