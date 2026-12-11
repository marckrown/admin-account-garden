import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { defaultSettings, productsQuery, settingsQuery, type Product, type Settings } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — RedLine Customs" },
      { name: "description", content: "Edit your store." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin — RedLine Customs" },
      { property: "og:description", content: "Edit your store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

const input = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
const btn = "rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50";

function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(false); return; }
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin")
      .then(({ data }) => setIsAdmin((data ?? []).length > 0));
  }, [session]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <span className="font-display text-xl font-bold uppercase">Store editor</span>
          <div className="flex gap-4 text-sm">
            <Link to="/" className="text-muted-foreground hover:text-foreground">View store</Link>
            {session && <button onClick={() => supabase.auth.signOut()} className="text-muted-foreground hover:text-foreground">Sign out</button>}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">
        {!ready ? null : !session ? <AuthForm /> : !isAdmin ? (
          <p className="text-muted-foreground">This account isn't the store owner. Only the first account created can edit the store.</p>
        ) : (
          <div className="space-y-12"><SettingsEditor /><ProductsEditor /></div>
        )}
      </main>
    </div>
  );
}

function AuthForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [setupAvailable, setSetupAvailable] = useState(false);
  const [setupChecked, setSetupChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let active = true;
    supabase.rpc("owner_setup_available").then(({ data, error }) => {
      if (!active) return;
      setSetupAvailable(!error && data === true);
      setSetupChecked(true);
      if (error) setMsg("Owner setup is not configured yet. Please contact the site administrator.");
    });
    return () => { active = false; };
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("");
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    if (res.error) setMsg(res.error.message);
    else if (mode === "up" && !res.data.session) setMsg("Check your email to confirm your owner account. The setup button will disappear after the first owner is created.");
    else if (mode === "up" && res.data.session) {
      const { data: available } = await supabase.rpc("owner_setup_available");
      setSetupAvailable(available === true);
      setMode("in");
      setMsg("Owner account created. You can now sign in.");
    }
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-xl border border-border bg-card p-6">
      <h1 className="font-display text-2xl font-bold uppercase">{mode === "in" ? "Owner Login" : "Create Owner Account"}</h1>
      <input className={input} type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className={input} type="password" placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
      {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
      <button className={`${btn} w-full`}>{mode === "in" ? "Sign in" : "Create owner account"}</button>
      {mode === "in" && setupChecked && setupAvailable && (
        <button type="button" onClick={() => { setMode("up"); setMsg(""); }} className="w-full rounded-md border border-primary px-4 py-2 text-sm font-bold text-primary hover:bg-primary/10">
          Create Owner Account
        </button>
      )}
      {mode === "up" && (
        <button type="button" onClick={() => { setMode("in"); setMsg(""); }} className="w-full text-sm text-muted-foreground hover:text-foreground">
          Back to owner login
        </button>
      )}
    </form>
  );
}

const settingLabels: Record<keyof Settings, string> = {
  storeName: "Store name", tagline: "Tagline (above headline)", heroTitle: "Headline", heroText: "Intro text",
  heroButton: "Headline button text", aboutTitle: "About section title", aboutText: "About section text",
  discordUrl: "Discord invite link", buyButtonText: "Buy button text", footerText: "Footer text",
};

function SettingsEditor() {
  const qc = useQueryClient();
  const { data } = useQuery(settingsQuery);
  const [form, setForm] = useState<Settings>(defaultSettings);
  const [status, setStatus] = useState("");
  useEffect(() => { if (data) setForm(data); }, [data]);
  const save = async () => {
    setStatus("Saving…");
    const { error } = await supabase.from("site_settings").update({ data: form, updated_at: new Date().toISOString() }).eq("id", 1);
    setStatus(error ? `Couldn't save: ${error.message}` : "Saved!");
    void qc.invalidateQueries({ queryKey: ["settings"] });
  };
  return (
    <section>
      <h2 className="mb-4 font-display text-3xl font-bold uppercase">Site text</h2>
      <div className="grid gap-4 rounded-xl border border-border bg-card p-6 md:grid-cols-2">
        {(Object.keys(settingLabels) as (keyof Settings)[]).map((k) => (
          <label key={k} className={`space-y-1 text-sm ${k.endsWith("Text") && k !== "buyButtonText" && k !== "footerText" ? "md:col-span-2" : ""}`}>
            <span className="text-muted-foreground">{settingLabels[k]}</span>
            {k === "heroText" || k === "aboutText" ? (
              <textarea className={input} rows={3} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            ) : (
              <input className={input} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            )}
          </label>
        ))}
        <div className="flex items-center gap-3 md:col-span-2">
          <button onClick={save} className={btn}>Save site text</button>
          <span className="text-sm text-muted-foreground">{status}</span>
        </div>
      </div>
    </section>
  );
}

function ProductsEditor() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery(productsQuery(true));
  const refresh = () => qc.invalidateQueries({ queryKey: ["products"] });
  const add = async () => {
    await supabase.from("products").insert({ name: "New product", sort_order: products.length + 1 });
    void refresh();
  };
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-3xl font-bold uppercase">Products</h2>
        <button onClick={add} className={btn}>+ Add product</button>
      </div>
      <div className="space-y-4">
        {products.map((p) => <ProductRow key={p.id} p={p} onChange={refresh} />)}
      </div>
    </section>
  );
}

function ProductRow({ p, onChange }: { p: Product; onChange: () => void }) {
  const [f, setF] = useState(p);
  const [status, setStatus] = useState("");
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setF({ ...f, [k]: v });
  const save = async () => {
    setStatus("Saving…");
    const { id: _id, created_at: _c, ...rest } = f;
    const { error } = await supabase.from("products").update({ ...rest, price: Number(rest.price) || 0 }).eq("id", p.id);
    setStatus(error ? `Couldn't save: ${error.message}` : "Saved!");
    onChange();
  };
  const remove = async () => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    await supabase.from("products").delete().eq("id", p.id);
    onChange();
  };
  return (
    <div className="grid gap-3 rounded-xl border border-border bg-card p-5 md:grid-cols-4">
      <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Name</span><input className={input} value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
      <label className="space-y-1 text-sm"><span className="text-muted-foreground">Price ($)</span><input className={input} type="number" step="0.01" value={f.price} onChange={(e) => set("price", Number(e.target.value))} /></label>
      <label className="space-y-1 text-sm"><span className="text-muted-foreground">Order</span><input className={input} type="number" value={f.sort_order} onChange={(e) => set("sort_order", Number(e.target.value))} /></label>
      <label className="space-y-1 text-sm"><span className="text-muted-foreground">Category</span><input className={input} value={f.category} onChange={(e) => set("category", e.target.value)} /></label>
      <label className="space-y-1 text-sm"><span className="text-muted-foreground">Framework</span><input className={input} value={f.framework} onChange={(e) => set("framework", e.target.value)} /></label>
      <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Image link</span><input className={input} placeholder="https://…" value={f.image_url} onChange={(e) => set("image_url", e.target.value)} /></label>
      <label className="space-y-1 text-sm md:col-span-4"><span className="text-muted-foreground">Description</span><textarea className={input} rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} /></label>
      <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Buy link (e.g. Tebex)</span><input className={input} placeholder="https://…" value={f.buy_url} onChange={(e) => set("buy_url", e.target.value)} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} /> Visible in store</label>
      <div className="flex items-center gap-3 md:col-span-4">
        <button onClick={save} className={btn}>Save</button>
        <button onClick={remove} className="rounded-md border border-destructive px-4 py-2 text-sm text-destructive hover:bg-destructive/10">Delete</button>
        <span className="text-sm text-muted-foreground">{status}</span>
      </div>
    </div>
  );
}
