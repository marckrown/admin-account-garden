import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { fetchDownload } from "@/lib/checkout.functions";

export const Route = createFileRoute("/download")({
  validateSearch: z.object({ session_id: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Your download — RedLine Customs" },
    { name: "description", content: "Access your purchased RedLine Customs product file." },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: "Your download — RedLine Customs" },
    { property: "og:description", content: "Access your purchased RedLine Customs product file." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Download,
});

type Res = Awaited<ReturnType<typeof fetchDownload>>;

function Download() {
  const { session_id } = Route.useSearch();
  const get = useServerFn(fetchDownload);
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!session_id) { setErr(true); return; }
    get({ data: { sessionId: session_id } }).then(setRes).catch(() => setErr(true));
  }, [session_id, get]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-8 text-center">
        {err ? <p>We couldn't find this order.</p>
          : !res ? <p className="text-muted-foreground">Checking your payment…</p>
          : res.status === "ok" ? (<>
              <h1 className="font-display text-3xl font-bold uppercase">Thanks for your order!</h1>
              <p className="text-muted-foreground">{res.name}</p>
              <a href={res.url} className="inline-block rounded-md bg-primary px-6 py-3 font-bold uppercase text-primary-foreground hover:bg-primary/90">Download file</a>
              <p className="text-xs text-muted-foreground">Keep this page's address to download again later.</p>
            </>)
          : res.status === "nofile" ? <p>Payment received for {res.name}. The seller hasn't attached the file yet — contact them on Discord.</p>
          : res.status === "unpaid" ? <p>Your payment hasn't gone through yet. Refresh this page in a moment.</p>
          : <p>We couldn't find this product.</p>}
        <Link to="/" className="block text-sm text-muted-foreground hover:text-foreground">Back to store</Link>
      </div>
    </div>
  );
}
