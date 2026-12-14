import { z } from "zod";

const mediaSchema = z.object({
  type: z.enum(["image", "video"]),
  url: z.string().optional(),
  path: z.string().optional(),
}).refine((m) => Boolean(m.path) || Boolean(m.url && isMediaUrl(m.url)));
export type ProductMedia = z.infer<typeof mediaSchema>;
export function isMediaUrl(url: string) {
  try { return ["https:", "http:"].includes(new URL(url).protocol); } catch { return false; }
}
export function readMedia(value: unknown): ProductMedia[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => { const parsed = mediaSchema.safeParse(item); return parsed.success ? [parsed.data] : []; });
}
export function productMedia(value: unknown, cover: string): ProductMedia[] {
  const media = readMedia(value);
  return cover && isMediaUrl(cover) && !media.some((m) => m.url === cover)
    ? [{ type: "image", url: cover }, ...media] : media;
}
export const mediaMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "video/mp4", "video/webm", "video/quicktime"];
export function validateMediaFile(file: { type: string; size: number }): string | null {
  if (!mediaMimeTypes.includes(file.type)) return "Choose a JPG, PNG, WebP, GIF, AVIF, MP4, WebM, or MOV file.";
  return file.size > 250 * 1024 * 1024 ? "Each photo or video must be 250 MB or smaller." : null;
}
