# Nexora — Design

Approved scope: English institutional website. No portfolio or references to LEVEL UP or Fox In. Nora is the flagship, brand image and human-facing interface. No headquarters or phone. Contact uses a validated mailto composer to mail@nexora-labs.tech.

International development studio for platforms, apps and SaaS. Web only. Inspired by the supplied reference: black canvas, sculptural luminous loops, oversized serif italic paired with crisp sans, generous editorial spacing and thin rules.

## Brand & Colors

Consistency correction: the web studio keeps its own near-black #060709 canvas in both light and dark browser/theme contexts. Generic dark-theme tokens must not override brand background, ivory foreground or hairlines. Preserve metallic ribbon highlights rather than adding a grey overlay or increasing whole-page brightness. No layout, logo, Nora or backoffice logic changes.

One token set, consumed per platform:

- **Web & desktop**: CSS variables in `packages/web/src/web/styles.css` (desktop loads the web UI).
- **Mobile**: `Colors.light` / `Colors.dark` in `packages/mobile/constants/theme.ts`, read via `useColors()`; `userInterfaceStyle: "automatic"` follows the system light/dark setting.

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| primary | #53dce9 | #53dce9 | Cyan emphasis, with lime #bdf069 |
| background | #060709 | #060709 | Almost-black canvas |
| card | #101113 | #101113 | Restrained panels |
| foreground | #f3f2ee | #f3f2ee | Ivory text |
| mutedForeground | #a2a4aa | #a2a4aa | Secondary text |
| border | #262626 | #262626 | Hairlines |
| destructive | #DC2626 | #EF4444 | Delete / errors |

## Typography

Self-hosted Poppins body and navigation, Cormorant Garamond italic display. Hero combines 110–130px serif and 90px sans; 55–65px on mobile. 1280px max width, 64px desktop gutters, 24px mobile gutters. Nora portrait unchanged. Nexora wordmark evolves from the supplied logo: geometric ivory N/E/O/R, crossed lime/cyan X and an outline triangle replacing A, without an internal bar. Portuguese cover retained as source only. Motion respects reduced-motion.

## Brand entrance (approved October 9)
Home only: approximately 2.5-second full-screen dark entrance, vector wordmark draws in then dissolves to the existing editorial site. One play per browser session, explicit English skip button. Reduced-motion users and internal/backoffice/proposal routes bypass it. Main content is inert during the entrance; keyboard focus is returned to content on completion. Use the same crisp vector identity in header, footer, private workspace, commercial proposals, favicon and social card. Preserve content, Nora effects and financial/auth logic.

## Pages & Screens

Single-page editorial website with anchored Studio, What we build, Nora and Contact sections. Nora feature uses original portrait. Contact opens a keyboard-accessible modal. No unsupported language selector; English dictionary prepared for future locales. SEO and social image are branded.

- **Web — Home** (`packages/web/src/web/pages/index.tsx`) — what the user sees first.
- **Mobile — Home** (`packages/mobile/app/(tabs)/index.tsx`) — main tab.
- Add web pages under `src/web/pages/` (+ route in `app.tsx`); mobile tabs under `app/(tabs)/`, stack/modal screens under `app/`.

## Key User Flows

## Backoffice extension (approved)
Private Portuguese web backoffice at /backoffice, no public navigation. Email/password and managed Google sign-in, server-side allowlist restricted to verified mail@nexora-labs.tech. No public credential signup. Database-backed pricing settings, quotes (optimistic revisions), actual costs/income ledger by development/recurring phase, and revocable expiring proposal/catalogue snapshots. Client shares expose a strict whitelist, never internal costs, hours or AI multipliers.
Visual: same dark studio brand, cyan/lime accents, practical fixed sidebar, generous workspace, compact labelled forms, sticky price summary, subtle rules and metrics. Full mobile stacking. Branded commercial proposals in English or Portuguese with print-to-PDF styling; noindex metadata.
Financial defaults: EUR, €65/hour sale, 15% contingency, 3× actual IA credit cost. Proposed editable €30 internal hourly cost, 40% minimum gross margin. VAT starts at 0 solely as an unconfigured assumption, clearly warned. Prices are own suggested reference rates, not market data. No live consumption integration, automatic billing, certified invoices, email sending or tax/legal advice. Existing public site and Nora animation stay unchanged.

Nora update: replace static portrait with the exact original LEVEL UP public video loop (`https://levelup-family.online/nora/nora-loop.webm`, MP4 fallback), copied into local public/nora. Preserve full 3:4 video framing and original shimmer, scanlines, moving cyan band and vignette effects. Silent autoplay, loop and inline playback. Pause control, reduced-motion poster, offscreen/hidden-page pause and error fallback. No AI backend or new media generation.

1. Read studio positioning, explore capabilities, meet Nora.
2. Open contact dialog, enter name/email/message, open email application with prefilled email, then send manually. Never claim mail has been sent by the site.
3. Contact fields stay in browser, no database or custom API. Disclosure explains this behavior. Managed analytics retained. Dialog traps focus, closes with Escape and restores focus. Mobile navigation closes on selection.

## Architecture

- **API**: typed oRPC client (`lib/api.ts` in each package) → the backend in `@template/web`. Query/mutation hooks live in `queries/` (one file per feature); pages/screens call them with `@tanstack/react-query`.
- **State/sync**: TanStack Query with optimistic updates for instant-feel interactions.
- **Auth / payments / uploads**: see `skills/app/references/` when those features are needed.

## Institutional email signature
Approved: reusable institutional signature, Outlook and Samsung Galaxy. Exact final text “Atenciosamente, Nexora”. Black #060709 compact banner with original NEXOR△, cyan/lime accents, live contact links and robust Arial fallback. Deliver PNG plus rich clipboard HTML signature through an unlisted /assinatura utility page on the existing managed app; no public navigation or intro. No email sent or account settings changed. Mobile plain-text fallback and app-specific guidance; client rendering unverified until recipient test.

Signature revision: user rejected the tall card. Replace with a slim horizontal 480×100-ish bar: small brand lockup left, fine vertical hairline, contact details right, closing as final line. Near-black, restrained metallic curve referencing website sculpture, no oversized triangle, no heavy blocks or tall spacing. PNG and live-link email fragment remain.

Signature reference revision: attached screenshot is authoritative. Discard conventional logo/contact columns. Reuse actual Sculpture component, Poppins + Cormorant italic, small NEXOR△ upper-left, lime-dot brand line, headline “building what / comes next.” and a cinematic metal ribbon on a horizontal 600×220 canvas. Contact footer and exact closing below; header rasterized for exact email font/metal fidelity, contacts/closing live text. Site itself untouched.

## Thin geometric identity refresh (approved)
Reconstruct from the two supplied screenshots, not from inaccessible Workshop source files. Thin geometric strokes, E as three independent bars, square-rounded O, open geometric R, cyan/lime crossing X and outlined triangular A. Restrained lower-right extrusion. Apply Nexora consistently to existing website, entrance, signature and social image; EXA is download-only. No layout, contact, Nora identity or backoffice logic changes. Preserve mail@nexora-labs.tech (not the reference screenshot's hello address). Export transparent ivory/dark SVG and crisp PNG variants. Two Samsung Galaxy S26 Ultra wallpapers at 1440×3120: Nexora with original site sculpture, and Nexora with the exact original Nora portrait, with clear clock and navigation areas.

## Portuguese site integration
Mount the approved Portuguese build as-is under `/pt/`, with independent assets and metadata. Only the specified draft labels, indexing and privacy text change. Keep the English site, styles, routes and fallback unchanged.

Visita virtual: pacote estático intacto. Na secção “Veja a funcionar”, emparelhar a nova ligação com a existente, usando o mesmo botão secundário, com quebra de linha quando não couberem.

Navegação: ligação “Português” no menu inglês existente. Em /pt/, manter os atalhos existentes e adicionar “Visita virtual”; em ecrãs estreitos, mostrar todos numa linha própria abaixo da marca, com quebra se necessário.

Escritório: servir o HTML e JPEG aprovados sem alterações ou dependências novas; em /pt/, inserir apenas a ligação de rodapé ao lado de Informação legal.

Soluções: montar o HTML aprovado sem alterações, reutilizar imagens da apresentação e inserir apenas as duas ligações pedidas na página inicial portuguesa.
