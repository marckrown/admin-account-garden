import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { startCheckout, getDownload } from "./checkout.server";

export const createCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ productId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const origin = getRequestHeader("origin") ?? `https://${getRequestHeader("host")}`;
    return startCheckout(data.productId, origin);
  });

export const fetchDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ sessionId: z.string().startsWith("cs_") }).parse(d))
  .handler(async ({ data }) => getDownload(data.sessionId));
