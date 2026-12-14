import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isMediaUrl, readMedia, validateMediaFile, type ProductMedia } from "@/lib/product-media";
import { ProductGallery } from "@/components/product-gallery";

export function ProductMediaEditor({ productId, name, value, onChange }: { productId: string; name: string; value: unknown; onChange: (items: ProductMedia[]) => void }) {
  const media = readMedia(value);
  const [url, setUrl] = useState("");
  const [type, setType] = useState<"image" | "video">("image");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const upload = async (files: File[]) => {
    const invalid = files.map(validateMediaFile).find(Boolean);
    if (invalid) { setStatus(invalid); return; }
    setBusy(true); setStatus("Uploading photos and videos…");
    const added: ProductMedia[] = [];
    try {
      for (const file of files) {
        const path = `${productId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const { error } = await supabase.storage.from("product-media").upload(path, file);
        if (error) throw error;
        added.push({ type: file.type.startsWith("video/") ? "video" : "image", path });
      }
      setStatus("Uploads ready. Click Save below to attach them to this product.");
    } catch { setStatus("Some uploads failed. Successful uploads are listed below; save them and try the others again."); }
    finally { if (added.length) onChange([...media, ...added]); setBusy(false); }
  };
  const field = "w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm";
  return <section aria-label={`Photos and videos for ${name}`} className="space-y-3 rounded-lg border border-border p-4 md:col-span-4">
    <h3 className="font-semibold">Product photos and videos</h3>
    <p className="text-xs text-muted-foreground">Add several files at once, or add direct photo/video links. Up to 250 MB per file. MP4 works best for videos. Click Save below when finished. These previews are separate from the file buyers receive.</p>
    <label className="block space-y-1 text-sm"><span>Upload photos and videos</span><input className={field} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime" disabled={busy} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) void upload(files); }} /></label>
    <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
      <select aria-label="Media type" className={field} value={type} disabled={busy} onChange={(e) => setType(e.target.value === "video" ? "video" : "image")}><option value="image">Photo</option><option value="video">Video</option></select>
      <input aria-label="Photo or video link" className={field} value={url} disabled={busy} placeholder="https://… (direct file link)" onChange={(e) => setUrl(e.target.value)} />
      <button type="button" disabled={busy} onClick={() => { if (!isMediaUrl(url.trim())) { setStatus("Enter a valid http or https photo/video link."); return; } onChange([...media, { type, url: url.trim() }]); setUrl(""); setStatus("Link added. Click Save below."); }} className="rounded-md bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">Add media link</button>
    </div>
    {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
    {media.length > 0 && <>
      <div className="max-w-sm overflow-hidden rounded-lg"><ProductGallery media={media} cover="" name={name} category="Preview" /></div>
      <ol className="space-y-2">{media.map((m, i) => <li key={`${m.path ?? m.url}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 flex-1 break-all">{i + 1}. {m.type === "video" ? "Video" : "Photo"}: {m.path?.split("/").pop() ?? m.url}</span>
        <button type="button" aria-label={`Move media ${i + 1} up`} disabled={busy || i === 0} onClick={() => { const next = [...media]; const previous = next[i - 1]; if (previous) { next[i - 1] = m; next[i] = previous; onChange(next); } }} className="rounded border border-border px-2 py-1 disabled:opacity-40">Move up</button>
        <button type="button" aria-label={`Remove media ${i + 1}`} disabled={busy} onClick={() => onChange(media.filter((_, index) => index !== i))} className="text-destructive">Remove</button>
      </li>)}</ol>
    </>}
  </section>;
}
