import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { fetchDownload } from "@/lib/checkout.functions";

export const Route = createFileRoute("/download")({
  validateSearch: z.object({ session_id: z.string().optional() }),
  head: () => ({ meta: [{ title: "Your downloads — RedLine Customs" }, { name: "description", content: "Access the files for your RedLine Customs order." }, { property: "og:title", content: "Your downloads — RedLine Customs" }, { property: "og:description", content: "Access your purchased resources." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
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
              {res.items.map((item, index) => <div key={index} className="space-y-3 rounded-lg border border-border p-4">
                <p className="font-semibold">{item.name}</p>
                {item.status === "ok" ? <a href={item.url} aria-label={`Download ${item.name}`} className="inline-block rounded-md bg-primary px-6 py-3 font-bold uppercase text-primary-foreground hover:bg-primary/90">Download file</a>
                  : <p className="text-sm text-muted-foreground">{item.status === "nofile" ? "The seller hasn't attached this file yet — contact them on Discord." : "This file is currently unavailable. Try again later or contact the seller on Discord."}</p>}
              </div>)}
              <p className="text-xs text-muted-foreground">Keep this page's address to download again later.</p>
            </>)
          : res.status === "unpaid" ? <p>Your payment hasn't gone through yet. Refresh this page in a moment.</p>
          : <p>We couldn't find this product.</p>}
        <Link to="/" className="block text-sm text-muted-foreground hover:text-foreground">Back to store</Link>
      </div>
    </div>
  );
}
