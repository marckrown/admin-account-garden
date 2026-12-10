import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Product = Database["public"]["Tables"]["products"]["Row"];

export const defaultSettings = {
  storeName: "RedLine Customs",
  tagline: "Premium FiveM scripts, maps & vehicles",
  heroTitle: "Build the server your players won't leave.",
  heroText:
    "Optimized, fully configurable resources for QBCore, ESX and standalone servers. Instant delivery, lifetime updates.",
  heroButton: "Browse products",
  aboutTitle: "Why RedLine?",
  aboutText:
    "Every resource is hand-built, tested on live servers and runs at near-zero resmon. Got a question? Our Discord support team answers fast.",
  discordUrl: "",
  buyButtonText: "Buy now",
  footerText: "Not affiliated with Rockstar Games or Cfx.re.",
};
export type Settings = typeof defaultSettings;

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<Settings> => {
    const { data } = await supabase.from("site_settings").select("data").eq("id", 1).maybeSingle();
    const saved = (data?.data ?? {}) as Partial<Settings>;
    return { ...defaultSettings, ...saved };
  },
});

export const productsQuery = (all = false) =>
  queryOptions({
    queryKey: ["products", all],
    queryFn: async (): Promise<Product[]> => {
      let q = supabase.from("products").select("*").order("sort_order").order("created_at");
      if (!all) q = q.eq("published", true);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
