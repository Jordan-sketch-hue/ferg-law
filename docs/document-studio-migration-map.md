# Document Studio migration map

Status: discovery complete; migration not yet merged.

## Source pilot

- Branch: `codex/document-studio-preview`
- Runtime: separate Next/Vinext application
- Preview: `https://legal-document-studio-worker-preview.jordanmorrisr.workers.dev`
- Persistence: Neon; review and delivery boundaries include Claude, PDF, email, WhatsApp and R2
- Production Ferguson Law `main`: untouched

## Public routes identified

- `/` — editorial Document Studio landing page
- `/catalogue` — service/category catalogue
- `/pricing` — pricing and plan choices
- `/how-it-works` — process explanation
- `/contact` — consultation/contact
- `/booking` — consultation booking
- `/intake/notice-to-quit` — guided intake
- `/policies` and `/faq` — trust and policy content

## Private and service routes identified

- `/account` — client workspace
- `/admin/review` — lawyer review cockpit
- `/api/admin/matters` — protected review queue
- Additional API routes under `/api` require route-by-route inventory before migration.

## Migration order

1. Stabilize the main-site preview project and confirm the correct Vercel project.
2. Port shared Document Studio brand styles and public catalogue/landing routes into the main Next app.
3. Port the Notice to Quit intake with its validation, save/review and error states.
4. Port account/review routes only after authentication and authorization boundaries are mapped.
5. Port provider integrations and data migrations only after environment names, Neon schema ownership and rollback are confirmed.
6. Run the SOP full-system sweep across every route and state.
7. Request owner acceptance before merge or production promotion.

## Current blockers

- The main-site `ferg-law` preview deployment is reporting an error, while the existing `ferguson-law` project deployment is ready.
- The pilot is a separate application structure, so copying pages without adapting layout, dependencies, auth and data contracts would be unsafe.
- Final media approval, WebP/responsive QA, production auth, provider credentials and privacy/security QA remain outstanding.

## Safety rule

Keep the existing standalone pilot and production site available until the migrated route passes rendered QA and backend verification. Do not merge this branch or change `main` during the port.
