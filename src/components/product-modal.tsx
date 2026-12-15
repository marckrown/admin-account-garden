import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { ProductGallery } from "@/components/product-gallery";
import type { Product } from "@/lib/store";

export function ProductModal({ product: p, added, onAdd, onClose }: { product: Product | undefined; added: boolean; onAdd: (id: string) => void; onClose: () => void }) {
  return (
    <DialogPrimitive.Root open={Boolean(p)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/65 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        {p && (
          // The inset values are the gap between the popup and the edge of the screen.
          <DialogPrimitive.Content className="fixed inset-3 z-50 overflow-hidden rounded-2xl border-2 border-primary bg-card shadow-[0_0_35px_2px_var(--primary)] md:inset-10 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
            <DialogPrimitive.Close aria-label="Close" className="absolute right-3 top-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-primary bg-background/90 text-foreground hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>

            {/* Phones: everything scrolls together. Wider screens: media left, details right. */}
            <div className="h-full overflow-y-auto lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
              <div className="bg-background pt-16 lg:min-h-0 lg:overflow-y-auto lg:pt-0">
                <div className="lg:flex lg:min-h-full lg:flex-col lg:justify-center">
                  <ProductGallery key={p.id} large media={p.media} cover={p.image_url} name={p.name} category={p.category} featured={p.featured} />
                </div>
              </div>

              <div className="flex flex-col lg:min-h-0 lg:border-l lg:border-border">
                <div className="flex-1 space-y-4 p-6 lg:min-h-0 lg:overflow-y-auto lg:p-8 lg:pt-16">
                  <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                    <span>{p.category}</span><span>•</span><span>{p.framework}</span>
                  </div>
                  <DialogPrimitive.Title className="break-words font-display text-3xl font-bold leading-tight md:text-4xl">{p.name}</DialogPrimitive.Title>
                  <DialogPrimitive.Description className="whitespace-pre-line break-words text-base leading-relaxed text-muted-foreground">{p.description}</DialogPrimitive.Description>
                </div>
                <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-border bg-card p-4 lg:static lg:px-8 lg:py-5">
                  <span className="font-display text-3xl font-bold text-primary">${Number(p.price).toFixed(2)}</span>
                  <button onClick={() => onAdd(p.id)} disabled={added} className="rounded-md bg-primary px-6 py-3 font-bold uppercase text-primary-foreground hover:bg-primary/90 disabled:opacity-60">{added ? "Added to cart" : "Add to cart"}</button>
                </div>
              </div>
            </div>
          </DialogPrimitive.Content>
        )}
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
