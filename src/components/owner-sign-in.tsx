import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function OwnerSignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(/not confirmed/i.test(error.message)
          ? "Your email isn't confirmed yet. Open your confirmation email, then sign in."
          : "Couldn't sign in. Check your email and password and try again.");
      }
    } catch {
      setMessage("Couldn't sign in right now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary";
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-lg border border-border bg-card p-6">
      <h1 className="font-display text-2xl font-bold uppercase">Owner sign in</h1>
      <input className={input} type="email" placeholder="Email" aria-label="Email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <input className={input} type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      {message && <p role="alert" className="text-sm text-muted-foreground">{message}</p>}
      <Button type="submit" disabled={busy} className="w-full font-bold">{busy ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}