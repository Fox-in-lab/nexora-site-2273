# Nexora website

## Decisions
- English-only public studio website, no public portfolio, headquarters or phone.
- Nora flagship feature using provided original portrait; Nexora logo provided by user.
- Editorial dark reference approved. Cyan/lime brand accents, serif/sans pairing.
- Contact dialog composes an email to mail@nexora-labs.tech using the visitor's email app; no direct sending, database or secret required.
- Locale dictionary prepared for future language additions. No live AI chat claimed.

## Progress
- Managed app initialized; design direction documented.
- Website, branded SEO/social image, self-hosted fonts and contact dialog implemented.
- First build passed; lint passed after accessibility fixes.
- Desktop and mobile browser checked. No JS errors. Contact composer and Escape verified; mobile navigation verified.
- Mobile decorative orbit overflow found and fixed with main overflow clipping.

## Final verification
- Responsive widths 360, 390, 768, 1024, 1440 verified with no horizontal overflow.
- Empty/invalid form validation, initial focus and focus restoration passed after fixing native dialog autofocus ordering.
- Final build and lint passed with no lint errors or warnings.
- Web service running on assigned port 4200.

## Next
- Deliver preview and collect user feedback.
- Domain publication/configuration remains in the platform UI; not asserted as live.

## Backoffice project
- Approved: private Portuguese backoffice, EUR/ex-VAT, €65/hour, 15% contingency, AI credits recorded as real EUR cost and sold at 3×, admin mail@nexora-labs.tech.
- Protected server-side oRPC procedures; Better Auth email/password + managed Google, public credential signup disabled. Admin provisioned with supplied secure password; no plaintext shown.
- Database: auth, settings, quote revisions, phase-separated expense/income ledger, expiring hashed-token share snapshots.
- Own suggested services: landing €1100, website €2800, web platform €7500, mobile €9500, SaaS €14000, AI integration €2200, consulting €65/h. Editable, not market claims.
- Editable hypotheses: internal cost €30/h, global minimum gross margin 40%, VAT 0 pending tax confirmation.
- Calculator protects non-AI and total margin, separates AI development/runtime, discounts non-AI only, VAT separate; immutable proposals and catalogue share strict public whitelist (no costs or AI multiplier).
- UI implemented: login, dashboard, quote editor, price settings/services, manual ledger, proposals/catalogue print layout.
- Next: push additional phase/catalogue schema changes, compile, lint, financial and security browser tests, remove test data, deliver.
 - Completed: schema pushed; email/password login, settings persistence, quote creation, ledger insertion, public quote/catalogue generation, PDF rendering, revocation and logout tested in Chrome.
 - Anonymous private API returns 401; public signup rejected; public JSON excludes internal costs, margins, hourly costs, AI multiplier and client email.
 - All backoffice mobile screens and public catalogue verified without horizontal overflow. No browser JS errors observed.
 - Financial tests passed exact examples and 500 random margin invariants. Full app/node TypeScript checks, build and lint passed.
 - Added cost-overrun and monthly AI budget alerts; explicitly manual accounting, not automatic consumption enforcement.
 - Test quote/ledger/shares removed. Initial plaintext provisioning password removed from env after hashing. Existing admin credential remains valid.
 - Managed Google button implemented but external OAuth sign-in was not completed during tests. Email/password is verified.

## Nora dynamic update
- User asked to reuse Nora skill and the dynamic portrait from levelup-family.online.
- Prior chat confirms skill existed, but no Nora SKILL.md is available in this sandbox. Did not claim to load it.
- Retrieved exact original public WebM, MP4 and poster from LEVEL UP. Reused shimmer, scanline, cyan band and vignette CSS found in live site's bundle.
- Added reusable NoraPortrait React component, original full 3:4 framing, muted looping inline playback, pause control, reduced-motion poster and offscreen/page-hidden pause.
- Browser verified actual video playback at 390 and 1440px, pause/resume and effect pause, reduced-motion still image, and zero overflow/JS errors.
- Build and lint passed. No new media generated; no branding or portfolio additions.
 
## Nexora animated entrance
- Approved home-only 2.5-second stroke-drawing logo entrance, once per session, with skip and automatic dissolve.
- Rebuilt brand as crisp SVG preserving lime/cyan X; A is now an outline triangle without an internal bar. Updated public header/footer, backoffice/proposals, favicon and social card. Original supplied JPEG preserved.
- Entrance keeps main content inert, locks scrolling, supports Escape/skip, restores focus and bypasses reduced-motion users. No intro on backoffice or proposal routes.
- Chrome verified timed completion, repeat-session bypass, skip, Escape, reduced-motion bypass, keyboard focus, 390/1440 widths, internal route bypass, and no JS errors. Screenshots inspected; corrected SVG social rasterization to preserve all strokes.
- TypeScript app/node checks and lint pass. Existing Nora, auth, accounting and analytics unchanged.
## Black canvas consistency
- User reported preview looks deep black while standalone looks grey/matte.
- Reproduced a concrete theme conflict: adding the generic dark class replaced #060709 with oklch(0.145 0 0). Removed that override; brand background, ivory text, secondary text and hairlines now match both contexts.
- Confirmed identical computed background rgb(6,7,9), foreground and border in light/dark at 390 and 1440px; screenshots inspected. Entrance and contact dialog still work, no overflow/JS errors. Build and lint passed.
- Specific user's standalone browser/domain was not inspected; this fixes the reproducible CSS conflict, not a verified device/display diagnosis. Publication via platform still needed for public domain update.

## Institutional email signature
- User approved clickable signature plus PNG, for Outlook and Samsung Galaxy, exact final closing “Atenciosamente, Nexora”.
- Added unlisted /assinatura page (no nav/intro), conservative table/inline-style email fragment, rich clipboard and plain-text copy, PNG download, app-specific instructions and rendering caveat.
- Banner reuses original vector brand rendered to PNG; uploaded public brand-only image for email access. Live mailto/site contacts and closing remain readable text even if images blocked.
- Exported 960x588 full-signature PNG, text fallback and email HTML fragment as txt outside app; screenshot inspected.
- Verified loaded image, both clipboard modes, links, exact final text, mobile/desktop widths, no JS errors; build/lint pass. Outlook/Samsung actual client rendering not tested and no accounts configured or emails sent.

## Signature slim-bar revision
- Replaced rejected tall card with 480×101px horizontal bar, compact logo left, subtle metallic curve, vertical hairline, live email/site right and exact closing last.
- New public lockup PNG, updated email fragment, PNG export (1440×303), and utility page. Mobile preview scrolls locally without document overflow; plain text fallback remains.
- Screenshot inspected, final closing/image load verified; build/lint pass. Actual mail client rendering remains unverified.

## Signature screenshot-reference revision
- User supplied mobile site screenshot and explicitly requested its slogan/type/art. Replaced conventional bar with 600×299 editorial signature using actual Sculpture component and self-hosted Poppins/Cormorant, small logo, exact site slogan and metallic loops.
- Brand artwork rasterized at 3x for mail font fidelity, public brand PNG uploaded; contacts and final closing remain live HTML text. Full PNG exported and visually inspected. Main website unchanged.
- Rich/plain clipboard verified after awaiting asynchronous status; mobile workspace overflow checked. Build/lint pass. Mail clients not directly tested.

## Screenshot-faithful thin logo refresh
- Approved reconstruction from screenshots; Workshop volume URL redirects to login, original vectors unavailable.
- Scope: Nexora across website/signature; EXA in downloads only; two 1440×3120 S26 Ultra wallpapers, one with original Nora.
- Preserve institutional mail address and existing layout, intro behavior, Nora and business logic.
- Completed: shared thin-stroke Nexora vector geometry, three-bar E, cyan/lime X, rounded-square O, geometric R, triangular A, restrained extrusion. Nexora applied to site, intro, internal logo, social and signature; EXA remains download-only.
- Exported 8 SVG and 8 transparent PNG logo variants (ivory/dark, extruded/flat), visual reference sheet and ZIP. PNG dimensions/alpha verified.
- Created two 1440×3120 phone wallpapers using the actual site sculpture and original Nora portrait (2x upscale, no new face generation). Inspected both; softened sculpture crop boundaries. Physical phone/widget behavior unverified.
- Regenerated signature 1800×897, uploaded new brand artwork and updated external HTML image URL. Contacts and exact final closing preserved; rich/plain clipboard verified.
- Chrome checks passed: 360/390/1440 no overflow, near-black background, new mark, original Nora video playback, timed/once-session intro, skip/Escape focus, reduced-motion bypass, internal no-intro. No browser JS errors.
- Full app/node TypeScript, build and lint passed (nonfatal bundle-size warning only). ZIP and images validated; no accounts configured or emails sent. Platform publication still needed to update public domain.

## Portuguese integration (approved)
- Downloaded and validated the approved ZIP. Recompiled the supplied Portuguese source in isolation, using the original project's analytics ID. No redesign or English page/route changes; the PT build is excluded from the English Tailwind scan.
- Mounted `/pt/`, `/pt/informacao-legal`, `/pt/privacidade` and their actual assets before the existing fallback; `/pt` redirects to `/pt/` and missing PT resources return 404. Draft labels removed; indexing enabled only on the PT homepage; canónicos preserved. PT privacy finalized for actual providers and cookieless statistics. No PT Runable badge.
- Verified the three pages at 390 and 1440 px, FAQ and links, metadata, cookies, assets and no overflow. Compared non-PT responses on the old vs new local production server; unchanged. Build, lint and server TypeScript pass. Not published.
