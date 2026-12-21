# Ferguson Law Document Studio — Design Status

Last updated: 2026-12-20

## Current stage

Stage 3 — controlled pilot prototype. This is an isolated preview, not Ferguson Law production.

## Public experience completed

- Editorial Ferguson Law landing page with new hero asset and public-only CTAs.
- Niche-specific catalogue for property, wills/estates, family, business/contracts and motor/title routes.
- Pricing page with bounded one-off offers and monthly tiers.
- Consultation page with complimentary 20-minute positioning and WhatsApp fallback.
- Four-step Notice to Quit intake with progress, save and review reassurance.
- Responsive navigation with mobile drawer control.

## Internal experience

- Lawyer review is separate at `/admin/review` and is not linked from the public landing page.
- Neon persistence, Claude review, rubric states, evidence anchors, audit events and delivery locks exist.
- PDF, email, WhatsApp, R2 upload and payment-adapter boundaries exist.

## Media

- Initial category/media batch is in `public/media`.
- Editorial Ferguson Law hero is `public/media/hero-ferguson-editorial.webp`.
- Remaining card/banner assets require final art-direction approval, WebP conversion and responsive QA.

## Deployment

- Git branch: `codex/document-studio-preview`.
- Worker preview: `https://legal-document-studio-worker-preview.jordanmorrisr.workers.dev`.
- Ferguson Law production site and `main` remain untouched.

## Remaining work

- Redesign account workspace and lawyer cockpit to the same editorial product system.
- Configure Cloudflare runtime secrets and provider credentials.
- Complete mobile, accessibility, privacy and security QA.
- Obtain Ferguson Law approval before any production promotion.

## Latest implementation pass
- Account workspace and private lawyer review now use the responsive Ferguson editorial shell.
- Public root verified HTTP 200 and contains no old matter/rubric/review-cockpit scaffold.
- Preview redeployed after a successful vinext production build.
- Production Ferguson Law site was not modified.

## CRM queue pass
- Protected `/api/admin/matters` endpoint added for owner/admin reviewers.
- Private review cockpit now loads a queue with payment, rubric completion and blocking-gap indicators.
- Client account remains isolated from `/admin/review`.

## CMS/CRM foundation pass
- Added migration `db/migrations/002_cms_crm.sql` for CMS services/media/revisions and CRM contacts, enquiries, tasks, notes and follow-ups.
- API/UI modules and production auth are still required before these tables are exposed to users.
