# Modernization audit

The V2 branch already has an approved SVG mark and hero illustration, lazy routes, a service and product catalog, persisted enquiries, and route-specific metadata. The earlier browser matrix covered 24 routes. Its Lighthouse runs identified long main-thread tasks and layout movement on the homepage.

- The shared stylesheet uses Inter for all text, repeats some header and hero rules, and has no color preference or reusable surface palette.
- The header already has accessible native disclosures and a mobile menu. It needs clearer active styling and a theme control.
- The home hero uses approved vector artwork, but the current composition and typography make the company positioning too easy to miss.
- The Services page uses equal-weight cards. It can emphasize the main application service and show the business benefit of each other service without changing the live catalog.
- Contact and quotation have inline validation. A focused layout should make the primary form, consent and follow-up expectations easier to scan.
- About, products, industries, insights, administration, legal pages and 404 can pick up the same typography and surface tokens. Keep existing routes, APIs and authentication intact.
- Keep animation off the critical path, preserve reduced-motion behavior, and verify the 320-pixel layout and both themes before deployment.

## Implementation

- **Typography and identity** use self-hosted Plus Jakarta Sans for headings and Inter for body text. The approved MAVIO mark, favicon, and teal highlights carry across the blue and cyan surface palette. The primary heading and supporting copy follow the new company positioning.
- **Shared UI** uses CSS variables for color, type, spacing, radii, shadows and motion. The sticky header adds a theme selector, the native service and product disclosure menus remain keyboard operable, and existing footer links continue to use the shared wordmark.
- **Light and dark** share semantic surface tokens. The initial HTML reads the saved choice before the app renders. System mode follows operating-system changes and both explicit modes persist locally.
- **Services and contact** use a featured bento card and benefit-focused catalog links, plus a project enquiry layout with inline validation and a next-steps panel. The API catalog and form submission contracts stay the same.
- **Motion** uses CSS transforms for hover and optional scroll reveals. Browsers without scroll-linked animation support display the content immediately. The reduced-motion rule suppresses animation.
- **Performance and discovery** use lazy-loaded WebP photos alongside the existing compact hero SVG. The two page photos dropped from 457,416 to 179,484 bytes combined. JPEG remains available for social sharing. The existing page titles, canonicals, Open Graph, structured data, robots rules, and sitemap remain in use, with a large-image social card hint added.

## Review artifacts

[Previous V2 captures](after) · [Modernized captures](modernized) · [Responsive results](modernization-responsive.json)

## Source map

- `src/styles.scss` contains the type scale, surface and theme tokens, responsive bento layout, focus styles, and reduced-motion interaction rules.
- `src/index.html`, `src/app/app.html`, and `src/app/app.ts` implement the startup theme, header control, and social metadata.
- `src/app/features/public.ts` and `src/app/features/enquiry.ts` contain the revised homepage, catalog, and enquiry layouts. Insights and solution details use the optimized WebP assets.
- `src/app/shared/brand-logo.ts` retains the approved logo with accessible names for both header and footer variants.
- `public/media` contains the new licensed heading font and WebP copies, as well as the existing approved mark and original sharing image.
- `e2e/enquiry.spec.ts` and `e2e/v2-routing.spec.ts` cover the revised links, form feedback, system theme selection, persisted preferences, and the mobile menu.

## Verification

The production build and two Angular unit tests passed. Four Playwright scenarios passed. The optional authenticated browser scenario was skipped because a browser test account was unavailable. The route matrix passed 336 checks across 24 routes, seven widths from 320 to 1920 pixels, and both themes. No horizontal overflow or uncaught JavaScript errors appeared in that matrix. The preview uses the existing local API and PostgreSQL service.

Lighthouse measured Performance 64 on desktop and 70 on mobile. Accessibility, Best Practices, and SEO scored 100 on both runs. Cumulative Layout Shift was below 0.001, and Total Blocking Time was 2.63 seconds on desktop and 8.93 seconds on mobile. These are local lab results. [Desktop report](modernization-desktop.json) · [Mobile report](modernization-mobile.json)
