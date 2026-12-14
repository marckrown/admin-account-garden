<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Project rules
- Store content (site text in site_settings.data jsonb, products table) is edited at /admin; writes go straight from the browser client and RLS restricts them to the admin role.
- The first account to sign up gets the admin role via a trigger on auth.users; roles live in user_roles.
- Product galleries use products.media JSON with image/video type and either a direct URL or a private product-media path; keep legacy image_url covers for existing products.
- Preview uploads use a private bucket with owner-only writes and published-product-scoped reads; browser galleries request expiring signed URLs so paid product-files access stays separate.
- Cart selection is transient React state on the storefront; each digital product occurs once to avoid duplicate purchases.
- Checkout reads published product prices server-side and stores product IDs on Stripe line items; downloads verify paid sessions and retain legacy single-product order support.
