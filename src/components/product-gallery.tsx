import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { productMedia } from "@/lib/product-media";

export function ProductGallery({ media, cover, name, category, featured = false, large = false }: { media: unknown; cover: string; name: string; category: string; featured?: boolean; large?: boolean }) {
  const items = productMedia(media, cover);
  const [selected, setSelected] = useState(0);
  const current = items[selected] ?? items[0];
  const { data: signedUrl, isError } = useQuery({
    queryKey: ["product-media", current?.path],
    enabled: Boolean(current?.path),
    staleTime: 40 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("product-media").createSignedUrl(current!.path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const url = current?.path ? signedUrl : current?.url;
  return <div>
    <div className="relative aspect-video overflow-hidden bg-secondary">
      {url ? current?.type === "video" ?
        <video key={url} src={url} controls={large} playsInline preload={large ? "none" : "metadata"} aria-label={`${name} video ${selected + 1}`} className="h-full w-full object-contain" /> :
        <img src={url} alt={`${name} photo ${selected + 1}`} width={640} height={360} loading="lazy" className={`h-full w-full ${large ? "object-contain" : "object-cover"}`} /> :
        <div className="stripes flex h-full items-center justify-center px-4 text-center font-display text-xl uppercase text-muted-foreground">{isError ? "Preview unavailable" : current?.path ? "Loading preview…" : category}</div>}
      {featured && <span className="pointer-events-none absolute left-3 top-3 rounded bg-primary px-2 py-0.5 text-xs font-bold uppercase text-primary-foreground">Featured</span>}
      {!large && items.length > 1 && <span className="pointer-events-none absolute bottom-3 right-3 rounded bg-background/80 px-2 py-0.5 text-xs">{items.length} photos &amp; videos</span>}
    </div>
    {large && items.length > 1 && <div className="flex flex-wrap gap-2 border-b border-border p-3" role="group" aria-label={`${name} photos and videos`}>
      {items.map((item, i) => <button key={`${item.path ?? item.url}-${i}`} type="button" aria-label={`Show ${name} ${item.type === "video" ? "video" : "photo"} ${i + 1}`} aria-pressed={i === selected} onClick={() => setSelected(i)} className={`rounded border px-2 py-1 text-xs ${i === selected ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{item.type === "video" ? "▶ Video" : "Photo"} {i + 1}</button>)}
    </div>}
  </div>;
}
