# MAVIO V2 review

This feature branch uses the monogram and architecture illustration from the supplied branding preview. The SVG artwork is unchanged. The shared BrandLogo component provides icon-only, horizontal and tagline lockups with text treatments for dark and light backgrounds. The favicon uses the same monogram.

- **Home and About** present the approved branding, founder introduction, technology stack, industries, delivery method and enquiry actions.
- **Services and Products** retain the API lists and link to eight service details and three product concepts. Product pages include illustrative dashboard content and early-access enquiries.
- **Industries and Insights** explain business scenarios and technology updates.
- **Contact and quotation** add field-specific feedback and preselection while preserving the existing enquiry API and references.
- **Administration** has a dedicated layout and responsive section navigation. Existing roles and authenticated data remain in use.
- **Shared UI** includes sticky navigation, native disclosure menus, a mobile menu, a corporate footer, stylesheet tokens, visible focus, reduced motion, and a branded missing-page view.
- **Discovery** includes route titles and metadata, organization structured data, a sitemap, robots rules, and a favicon. The app remains client-rendered inside the existing Render container.

[Baseline audit](Audit.md) · [Before images](before) · [After images](after) · [Responsive results](responsive-results.json) · [Changed files](Files.md)

## Verification

- Angular production build and 2 unit tests passed.
- 8 .NET tests passed against an isolated database in the local Docker PostgreSQL instance, including enquiry persistence, authentication, billing, and failure handling.
- 3 Playwright scenarios passed on the V2 Docker preview. The optional signed-in browser scenario was skipped because no browser-test account was configured. Backend integration checks covered sign-in and the persisted enquiry flow.
- Playwright checked direct navigation across 24 routes at 360, 390, 768, 1024, 1440, and 1920 pixels. Before captures cover the eight existing routes. New routes have after captures only.
- All 144 route and viewport checks passed with zero horizontal overflow or uncaught JavaScript errors.

## Lighthouse

Measured the final homepage preview in Chromium against the local Docker service. Scores are out of 100. These are lab results and do not measure field performance or establish WCAG conformance.

- **Desktop** — Performance 63, accessibility 100, best practices 100, SEO 100. Largest contentful paint 0.7 seconds and total blocking time 1,090 milliseconds. [Desktop report](lighthouse-desktop.json)
- **Mobile** — Performance 61, accessibility 100, best practices 100, SEO 100. Largest contentful paint 0.7 seconds and total blocking time 7,270 milliseconds. [Mobile report](lighthouse-mobile.json)

The homepage missed the performance target. Both traces show sizable unattributed long tasks and a layout shift around 0.15. Repeat the measurement on a production-like runner, profile JavaScript startup, and evaluate prerendering public pages before treating the performance target as met.

The policy copy describes the current implementation and needs review against the company’s actual operational and retention practices. Contact information and social links can be added when verified values are available.

The branded 404 is rendered by the Angular router. The current container’s SPA fallback still returns HTTP 200 for unknown public paths. Render deep links for the new routes require verification after an approved deployment.
