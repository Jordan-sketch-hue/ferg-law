# Document Studio main-site backend adapter

Status: mapped on feature branch; not deployed.

## Main-site system

- Database: Supabase migrations under `supabase/migrations`.
- Server client: `src/lib/supabase/server.ts`.
- Matter creation already exists through the `fl_open_matter` RPC.
- Existing client route: `src/app/api/client/start-matter/route.ts`.
- Auth and permissions must use the main site's Supabase session/admin patterns.

## Pilot-to-main mapping

| Pilot capability | Main-site adapter | Status |
|---|---|---|
| Neon `matters` insert | Supabase `fl_open_matter` RPC | mapped |
| Pilot `currentAccount()` | Supabase session/client auth | mapped, implementation required |
| `document_versions` | existing matter/milestone/file model | schema verification required |
| AI review | existing approved AI server utility | provider/config verification required |
| Lawyer review queue | existing admin/CRM matter screens | route mapping required |
| Audit events | existing CRM/audit conventions | schema verification required |

## Required implementation order

1. Confirm the allowed workflow type for `notice_to_quit` in the main migrations.
2. Add a protected adapter route under `src/app/api/tools/document-builder/matters` using the Supabase server client and existing RPCs.
3. Validate and sanitize the four intake fields server-side.
4. Store only the minimum required data and create an audit event.
5. Add the native multi-step client form and submit it only to the adapter route.
6. Verify the record in the CRM/admin queue and test unauthenticated, validation-error, retry and duplicate-submit behavior.

Do not copy the pilot Neon route directly and do not add a second database to the Ferguson Law site.
