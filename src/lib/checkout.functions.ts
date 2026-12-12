import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { startCheckout, getDownload } from "./checkout.server";

export const createCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ productIds: z.array(z.string().uuid()).min(1).max(100) }).parse(d))
  .handler(async ({ data }) => {
    const origin = getRequestHeader("origin") ?? `https://${getRequestHeader("host")}`;
    return startCheckout(data.productIds, origin);
  });

export const fetchDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ sessionId: z.string().startsWith("cs_") }).parse(d))
  .handler(async ({ data }) => getDownload(data.sessionId));
