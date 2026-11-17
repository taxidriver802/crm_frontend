# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Owners and admins (the office).** See everything. They price work, send
  estimates and invoices, chase money, and manage users, templates,
  automation and integrations. Mostly at a desk, but also on a phone.
- **Field agents (salespeople and crew leads).** See the leads, jobs and
  tasks assigned to them. They work from the field, often on a phone, and
  install the app as a PWA.
- **Homeowners.** Never sign in. They use token links from the company:
  intake, the shared estimate, the per-job portal and the shared invoice.
  They are usually on a phone.

## Product Purpose

Joist is a CRM for small residential roofing and exterior contractors.
Its one-line description is "The job, from first contact to paid."
(`src/lib/brand.js`).

The work it exists for is a loop: a lead comes in, someone talks to them, a
job is scoped and sold, it is scheduled and done, and it is billed and paid.
Success means the loop stays in view, the next step on any record is one
click away, and nobody loses their place while working.

## Positioning

Joist is for small residential shops that find AccuLynx, JobNimbus and
ServiceTitan heavy. It keeps one job loop in view (first contact → sold →
done → paid) with the next step always one click away, and it ships light
setup with sensible defaults.

## Operating Context

- Users arrive knowing the roofing incumbents and the trades tools (JobNimbus,
  AccuLynx, Roofr, Jobber, Housecall Pro). Familiar patterns from those tools
  and from modern sales CRMs are an asset.
- Field work happens on phones, sometimes with poor cell service. The biggest
  complaints about competitors are weak mobile apps and slow or failed photo
  uploads.
- Homeowners receive links and PDFs (estimates, invoices) and an invite or
  reset email from the company. A link sent to a homeowner cannot be unsent.
- Each company is a tenant with its own logo or monogram, palette and name.
  Staff each choose their own palette, scheme and density; company defaults
  sit under personal preferences.

## Capabilities and Constraints

- **Data model.** A lead can exist without a job. The job is the hub: it
  owns estimates, invoices, appointments, tasks, files and the conversation
  for one piece of work. A task belongs to exactly one lead or job;
  appointments are tasks with a time. Estimates become invoices (deposit and
  final), and payments settle invoices. The backend computes each job's next
  step and health.
- **Roles.** Owner, admin and agent. Owner and admin areas are gated.
- **Terminology.** "Today" is the home screen. "Leads" stays the customer
  list in the nav. Estimates have no index page; they live on their job.
  "Next step", "peek" and "health" are product terms.
- **Stack.** Next.js 16 App Router (JavaScript), React 19, Tailwind 3 on CSS
  variables, talking over REST to `crm_backend`. App screens are built in
  code. `crm_qa` runs Playwright against a staged build.
- **Decided, not built yet** (owner decisions in
  `docs/research/crm-ux-checklist.md`): a Jobs board that starts at Sold,
  gated stage drag, a Map view, inline edit split by risk, insurance field
  groups, quick-create drawers, duplicate warnings, a blue info status
  colour, and portal schedule and messages. A Contacts object is planned
  separately (`docs/research/contacts-plan.md`).
- **Out of scope for now.** Offline mode (photo uploads retry in the
  background instead) and financing.

## Brand Commitments

- **Two brands, never competing.** Joist is the product; the company is the
  tenant. Once a company is known, Joist steps back to one muted "Powered by
  Joist" line on customer pages and emails, and never appears in the staff
  shell. Rules and surfaces: `src/theme/brand.md`.
- **The Joist mark** is `src/assets/brand/joist-mark.svg`, the only drawing.
  Install icons and manifest colours are always Joist's, never a company's.
- **Voice.** Sentence case. Titles state the current context. Buttons name
  their action. Copy says what is true; errors say what happened and what to
  do (`docs/design-language.md`, "Copy").

## Evidence on Hand

- **No real customers yet.** Rooftop Realty is seed and QA data, and its logo
  belongs only to that row. Never invent customers, testimonials, usage
  numbers, reviews or pricing.
- **User research:** `docs/research/crm-ux-expectations.md` (competitor docs
  and public reviews, 2026-11-13), `crm-ux-checklist.md` (the standard, with
  owner decisions that outrank the research) and `crm-ux-audit.md` (the app
  measured against it).
- **Decision log:** `crm_backend/docs/EXPERIMENT_UI_UX.md`.

## Product Principles

1. **The phone matters more than desktop polish.** Field agents and
   homeowners are on phones; the office can absorb a rougher desktop edge.
2. **Familiarity beats novelty.** Use patterns contractors already know, and
   don't churn screens people have learned.
3. **Keep your place; the next step leads.** Records open beside the list,
   the URL holds the state, and every record says what to do next.
4. **Sensible defaults, light setup.** A small shop should be working on day
   one without configuring anything.
5. **Undo over confirm.** Reversible actions apply with Undo; confirm only
   what cannot be undone and anything sent to a homeowner.

## Accessibility & Inclusion

- **Target: WCAG 2.2 AA.**
- Tap targets of at least 44px on coarse pointers.
- A Reduce motion preference and `prefers-reduced-motion` are honoured.
- Light, dark and system schemes for staff on every signed-in screen;
  customer pages stay light.
- Still open: a keyboard focus audit, a high-contrast palette, and measured
  contrast across palettes.
