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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- App state lives in `src/lib/store.ts`; for signed-in accounts `src/lib/cloud.ts` mirrors it to the per-user `user_state` row (and uploads to the private `attachments` bucket under `<uid>/`). Keep reads/writes going through the store so moving to shared marketplace tables stays one swap.
- Admin rights come only from `user_roles` (checked in cloud sync), never from client-editable state, so a signed-in user can't grant themselves admin.
- Request-to-office distribution logic is the pure `officeCanReceive` in `src/lib/matching.ts` (with tests); move it server-side unchanged when a backend exists.
- Mobile screens wrap in `MobileFrame` (max 480px, RTL); admin screens use `AdminShell` (desktop) and require role `admin`.
- Unconnected services (SMS OTP, payments, WhatsApp, file storage) must show an explicit "not activated / demo" state, never fake success.

- Owner (super_admin) role is granted only by a DB trigger when a confirmed auth phone matches `owner_phones`; never from client code. Packages, subscriptions and contract requests live in their own tables managed from /admin.
