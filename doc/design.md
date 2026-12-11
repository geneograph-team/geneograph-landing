---
name: GeneoGraph landing
description: The Art of Discovery — design-system foundation
---

# GeneoGraph landing design

The site follows the founder-approved **Art of Discovery**:
contemporary editorial composition, confident typography and rich fixed color
fields that introduce a connected genealogy research workspace. It covers the
editorial homepage and the About, Getting started, Help, Contact and Legal
pages without changing prototype behavior.

## Palette

The site UI uses semantic roles from the prototype's GeneoGraph v3.3.0
palette at commit `9bfcb00e9f94423c618d385bfafd98a704375111`.
`build/palette-source/` stores the pinned JSON and CSS;
`scripts/sync-palette.js --verify` compares both sources and the
generated `src/core/palette.css`. Use `--write` to regenerate
after a separately reviewed source update. UI surfaces, foregrounds, borders,
primary/on-primary, selections, controls, status and category accents use these
roles. Heritage Green is #1C6B46 in light and #2FAE74 in dark. The proposed
prototype accent experiment #557 is not part of this palette.

Editorial fields are independent of appearance preference:

| Role | Value | Accessible pairing |
| --- | --- | --- |
| Forest | #153D29 | Ivory, 10.08:1 |
| Cover Green | #143B2E | Ivory, 10.29:1 |
| Ivory | #F3E9D7 | Forest, 10.08:1 |
| Terracotta | #B94D32 | White, 5.04:1 |
| Burgundy | #703545 | Ivory, 7.64:1 |
| Editorial Blue | #334E76 | Ivory, 7.00:1 |
| Warm Sand | #BDA88A | Forest, 5.27:1 |

Ivory on Terracotta is approximately 4.18:1 and is not approved for normal
text. Editorial fields are not substitutes for UI status colors.

## Typography and components

Every page uses one type pairing, taken from the approved concept: **Georgia
display with system-ui text**. Headings and editorial moments use Georgia at
regular weight (italic for emphasis); body text, navigation, labels and forms
use system-ui. `core/base.css` sets system-ui on `body` and Georgia on `h1`–`h3`;
components set their own sizes. Both are system fonts: the site ships no web
fonts, so nothing is downloaded and no font license is distributed. Georgia
and the common system sans-serif fonts cover the English and Russian
alphabets. Form controls inherit the
surrounding font family through a base rule in `core/base.css`, because browsers
do not do so by default.

The layout baseline is 1320px. Reusable design styles live in
`src/core/base.css`; `.gg-button`, `.gg-control`, status
messages, the editorial section, grid and surface roles are exercised in the
local showcase. Keep native controls, meaningful labels, keyboard focus,
readable contrast, no inline CSS/JS and complete static content when motion is
reduced. Base resets, typography defaults, the shared wrap/section layout,
skip link and form basics sit in `core/base.css` and the shared footer in
`shared/footer.css`; each page keeps its own styles in `pages/<page>/`, and
the language suggestion bar lives in `shared/header.css`. Homepage styles and
scripts load only on the homepage.

## Appearance and motion

The initial appearance is System. Light and Dark are explicit overrides saved
independently of language and shared across landing pages. System follows changes
to the operating-system preference. An early external script applies the
preference; CSS media queries provide a System fallback without JavaScript.
Unavailable browser storage falls back to System. Motion follows the operating
system reduced-motion preference; no manual motion setting is stored. The
appearance control lives only in the footer; the local design-system showcase
keeps a native labeled select. The privacy notice discloses persistent appearance.

Appearance preferences cannot be handed to the separately hosted prototype:
the two origins do not share local storage and the prototype exposes no theme
URL contract. Its existing `?lang=` handoff remains unchanged.

## Local review

Run `npm run build:local` followed by `npm run serve:bin`. The English and
Russian local-only showcases are at `http://127.0.0.1:8787/design-system/`
and `http://127.0.0.1:8787/ru/design-system/`. The showcase is non-submitting
and excluded from production output and the sitemap. Header
placement (#14) and the product exhibition screenshots (#16) are accepted.

## Boundaries

Do not present illustrative artwork as real product UI or fictional records as
historical evidence. The founder created all landing screenshots and
illustrations; their rights are confirmed (see [compliance.md](compliance.md)). Preserve license, privacy and existing form
behavior.

## Shared header

The localized header component owns the available Product destinations: Overview
links to workspace and resets the exhibition to Build; Build, Organize,
Connect and Visualize link to build, organize, connect and geneograph. The
header row is Product, Discover, Getting started, About and Help: Discover
links to the fictional interactive example (#discover), as in the footer, and
the others to their localized routes. There is no Resources menu; pages are
listed in the header only once their routes exist in `build/navigation.js`.
Do not generate or link blank pages.
Desktop and mobile use the same definition. Language links retain the current
fragment when JavaScript is available and its target is still on screen; a
fragment the visitor has scrolled away from is dropped. The demo retains its locale parameter.
Homepage header and footer section links use fragment-only URLs, including
the logo and back-to-top, so the browser scrolls directly from the current
position instead of navigating to an index.html alias. Smooth
scrolling to homepage sections uses their document positions with the
header hidden in either direction, rather than the measured sticky-header
offset. Discover and Overview align to their section starts; outcome links
select the requested panel and align to the product section start. Gallery
tabs still switch in place. Research Group targets the start of the final
invitation and gives its signup button a brief one-time emphasis once
visible (static outline with reduced motion). Section targets receive
focus without a section-wide outline; reload or direct fragment entry
only corrects the position. Preserve ordinary scroll
visibility, keyboard focus, native fallback links, hashes and locale routes.
All navigation honors OS reduced motion, avoiding duplicate scrolls. On
other pages, homepage links retain their localized destination; legal
footer links use local fragments. The final invitation only gains minimum
height when needed for its start to reach the top of a tall viewport.

The homepage header follows the current chapter at the measured lower edge
of the sticky bar, in both scroll directions. Cover and Thread artwork use
Cover Green; the Thread reading-rule band and product spread use the exact
theme-aware background and text tokens; Discovery uses Editorial Blue;
Freedom of Perspective uses Burgundy; the closing invitation and footer
return to Cover Green. Reuse Ivory logo, controls and focus colors on the
fixed dark fields. Update tones immediately without changing the existing
hide-on-scroll behavior, dropdown surfaces or mobile menu. Supporting-page
header treatments remain unchanged.
Use a 1320px border-box editorial header grid with 28px inline gutters and
three independently balanced desktop zones (brand, centered navigation,
utilities/demo). The wordmark is 21px with tight tracking; navigation
is regular 14px in system-ui, with Georgia for the mobile menu links and menu
artwork captions.
The 76px desktop bar transitions to a compact 64px mobile bar
at 1120px to accommodate localized labels. The header's only utility
disclosure is the compact language menu, whose globe icon has an accessible
name. Ivory utility dropdowns, in the header and the footer, use Forest text
independently of the resolved appearance. Hover uses an underline without a background fill; only the
selected option has the pale green fill and selection check. Keyboard focus
retains a visible outline.
The full-width ivory desktop menu has a shared inner grid, prominent
overview, two-column outcome
links and editorial artwork. Show the desktop menu image in their natural
1672 × 941 proportions with the caption in a separate Cover Green band below;
center the artwork card alongside the links. Preserve the full image in
the mobile artwork strip too. The mobile overlay restores focus and background interaction on
dismissal; no-JavaScript navigation remains visible. The mobile artwork strip
uses its own image (`menu-mobile.webp`); the Product menu shows
`menu-product.webp`, so the two never repeat.

The shared header slides through its measured sticky top offset rather than
transforming the sticky element. Scroll updates coalesce per animation frame;
a 12px reversal threshold prevents small direction changes from restarting
visibility transitions. Keep the header fully shown until the page has
scrolled at least one header height. Editorial tones change immediately. Preserve menu,
focus and reduced-motion behavior. Rapid-scroll visual verification remains
required in the browser.

## Shared footer

The shared footer continues the #19 invitation in Cover Green with an
ivory mark and type. Match the reference's 1320px grid, 1:2.4 signature and
directory split, 23px wordmark, 29px Georgia tagline, 14px system-ui directory
and utility labels and fine rules. The directory
contains Product, Resources, About and Project. Local-test shows planned
destinations as noninteractive labeled entries; production exposes only
completed destinations. Use the existing navigation registry and locale links.
The footer's language and appearance controls are the header's disclosures:
icon, visible current value and chevron, opening an Ivory menu upward and
aligned to the control's start edge so it stays on screen on phones. The
language menu holds the same localized links language.js updates, so its
preference and fragment behavior apply, and it works without JavaScript. The
appearance summary shows the selected mode's icon (System, Light or Dark); its
System, Light and Dark buttons use the shared preference engine, highlight and
check the active row, and close the menu returning focus to it. Without
JavaScript the appearance control is hidden and System applies. One footer
menu is open at a time; an outside click or Escape closes it. Mobile keeps two
visible columns and one row of utilities, with 44px minimum target height.

## Cover and Thread

The cover and Thread follow the final concept's actual rendered typography:
Georgia/serif display and system-ui body. Like the header, this matches the
standalone concept's font fallback, and the later homepage chapters and About
use the same pairing. Both chapters use
the header's 1320px border-box grid and matching gutters. The sticky header
occupies normal flow, so cover height subtracts its measured height. Preserve
the two-line editorial headline where space permits. Russian uses a wider
headline measure and locale-scoped responsive type sizing, with normal word
boundaries and a slightly stronger artwork fade for contrast. Frame the
2172 × 724 hero panorama at 94% of normal cover scale, approximately 11%
smaller than the previous animated framing. Keep the existing focal
anchors, feather the image edges into Cover Green, and retain only subtle
vertical scroll translation. Use the same framing without motion.
Keep body copy measure unchanged; narrow or enlarged-text layouts may wrap naturally. Retain the translucent artwork overlay, exact CTA
hierarchy, italic Thread heading, continuous vector path and fine footer rule.
Keep the localized “People, evidence and ideas — together. One discovery
leads to another.” as one paragraph with unified typography in the Thread
copy, wrapping naturally at narrower widths, not in the footer.
The localized cover links to the real demo and workspace. The founder approved the second generated Art Deco
Thread artwork on 4 December 2026: document, portrait and riverside town,
with translucent geometry and localized archival textures. Use the full
1981:793 artwork as three precisely aligned diagonal masks of the full
artwork, preserving its aspect ratio and leaving the separate Discovery
illustrations unchanged. Slightly desaturate and darken the artwork and
use a soft Cover Green edge overlay below the trace, echoing the hero.
The outer crops begin up to 50px apart from their assembled positions
(capped at 8vw on narrow screens). They assemble during the first 30% of
the existing scroll progress; then a single warm Ivory light travels along a graceful two-loop SVG path from outside
the left edge to beyond the right edge, with a short, progressively fading
trail. The 2.3px Ivory trail uses stronger graduated opacity and a soft
glow. No pins, static full cord or timer-driven repetition. A more generous
420px desktop band and responsive padding give the chapter room to breathe.
Wait until the whole green band is visible (or the whole artwork for
taller stacked content). Scroll progress spans 78% of viewport height,
capped at 660px and the natural visible travel before the artwork reaches
the viewport top. No sticky interval or extra scroll spacer: the green
band ends immediately after its normal content padding. Derive the dot
and all visible trail segments from the same SVG route geometry so the
trail always meets the dot. Reduced motion and no JS show the complete
artwork without a moving trace. The cover artwork remains unchanged. The new artwork is
illustrative, not a product screenshot or verified historical record.
The approved Thread artwork is stored at
`src/images/home/thread-art.webp`, resized to 1480 × 592 without other
changes.

Decorative illustrations are stored at about twice their largest displayed
width (measured up to a 1920px viewport) and keep their design aspect ratio in
`width`/`height` attributes and CSS. Prototype captures and the evidence items
that open in the full-size viewer keep their original files; they are not
resized or recompressed. The four evidence photos also have `-small` copies
(460–700px) that the discovery cards display, so the viewer still opens the
originals. The cover adds 1200px and 1800px copies through `srcset`, chosen
only below the 600px layout where it is drawn at about 147vw; desktop keeps
the 2172px original. Root paths in `srcset` are made page-relative like `href`
and `src`.

## Homepage implementation

The homepage includes the cover, Thread, product exhibition, fictional
discovery board, editorial chapter and closing invitation. Each is one partial
in `src/templates/components/home/` (`cover`, `thread`, `product`, `discover`,
`perspective`, `invitation`), with matching class names and `home.*`
translation groups; `home.css` keeps them in the same order. The exhibition's
screenshots come from one data list and a light/dark `capturePair` macro. The exhibition follows
the reference's numbered horizontal index, theme-aware neutral surface, printed
accent planes, large screenshot and adjacent story/detail/CTA column. It uses
Georgia and system-ui to match the reference rendering. Each outcome shows
founder-accepted paired Light/Dark captures of the prototype's Whiskerfield
sample with the interface in English (`<outcome>-<view>-light.webp` and
`-dark.webp` in `src/images/screenshots/`); the resolved appearance selects
the pair. Both locales use the same images with localized captions and
alternative text. Connect uses Relationships as its main view and Places as
its detail. The main-image caption identifies the fictional sample
only; module names appear once in the story column.

The section keeps one size whichever outcome is selected, in both
languages. The accent frame has a fixed shape (1.75:1 on desktop, 1.12:1 on
phones) and each main screenshot is centered whole inside it on desktop (a
top-anchored crop on phones). In the story column the heading stays at the top
and the CTA at the bottom, and the detail screenshot takes the remaining space
(cropped from its top left; the viewer opens it whole). With the script
running, all four outcomes share one grid cell, so the section always has the
tallest outcome's height; inactive outcomes are invisible and their images are
not displayed, so they are not downloaded until selected. The outcome CTA uses the
base accent with white text in Light and the lighter accent with dark text in
Dark, including the OS fallback without JavaScript. Outcome links keep stable fragments for
direct entry and no-JS (which shows all four spreads), but selecting an
outcome does not change the address. The native modal viewer enhances direct
image links: a framed window up to 92% of the viewport with a caption bar and
close button over the dimmed, still-visible page, closed by the button,
Escape or a click outside, with focus restored. No mocked interface is presented as real software.

## The Anatomy of Discovery

Keep the fixed Editorial Blue chapter, heading “One clue. *A new
perspective.*” (replaced the earlier slogan under #82), and fictional Anna Keller research question. The founder approved
a sculptural Art Deco installation on 4 December 2026: deep navy, directional
sunlight, burgundy and terracotta curves, smooth glass, stone platforms and a
bronze podium. Use the approved 1672 × 941 architectural base and a separately
masked foreground arch, with four transparent archival images and a paper note
as independent native controls. Feather all four edges of the decorative
raster layers into Editorial Blue using wider, graduated alpha stops
(12% on the sides, 14% at the top and 16% at the bottom). Apply identical
masks to the architectural base, foreground arch and atmospheric scrim;
the desktop scrim gently darkens the left and upper field. Keep evidence
and live text unfaded, without a rectangular image boundary.
Captions, question, note and context stay localized HTML. The illustrative marriage record contains invented period
details; do not treat them as new facts or make the possible portrait identity
certain.

Place Anna on the left stone ledge, the record against the central glass,
Emil's possible portrait on the right burgundy pedestal, the town on the lower
platform and the note on the bronze podium. Place the town card in front of
the foreground arch so its full caption remains legible. Align the note's
live text with the slanted paper plane, preserving its aspect ratio and
inner margins. Use contact shadows, subtle hover lift and an illuminated
selected edge with a check. The selected and keyboard-focused evidence
stays above decorative layers, including when hovered. Highlight related evidence,
remember which objects have been inspected during the visit and briefly reveal
only relevant light traces on selection. Tentative portrait connections are
dashed. Do not use permanent strings, pins, or a required discovery sequence.
All five clues are available from the beginning. Keep the existing live
localized context and initial Anna selection. Subtle pointer parallax affects
only the background and foreground together, never the controls.

Below 1100px, move the question above the scene and context below it. Below
700px, use an accessible two-column archival arrangement with the installation
as a backdrop. No JS shows all clues and explanatory text in flow. OS reduced
motion disables lifting, parallax and connection animation. Keep visible
keyboard focus and explicit uncertainty language. No extra demo CTA or new
dependencies. The new generated images are illustrative, not historical
evidence. Seven optimized WebP binaries are included in
`src/images/discovery/` and named explicitly in the asset allowlist. Existing unrelated artwork and the hero and Thread remain intact.

## Freedom of perspective

The manifesto follows the exact reference's compact Burgundy/Ivory split
spread, using the common 1320px grid, 1.22:.82 column ratio, artwork crop
(1.55 aspect ratio and 49%/52% focal point), Georgia heading and system-ui
body. At tablet widths the artwork crop becomes closer to square; at 700px
and below the figure and copy stack. Use `geneograph-prism-of-history.webp`
for the replacement artwork. Retain `about-practice.webp` for the About
principles spread. The homepage artwork has a localized
accessible description, but no visible artwork caption, as requested by the
founder. Keep the approved short bilingual message and italic second
headline; no CTA, sample invitation or prototype instructions. Those belong
to the final invitation. Both themes retain the fixed editorial colors.

## Closing invitation

Reuse the reference's Cover Green field, geometric corner art, shared 1320px
grid, wide heading with italic second line and two unequal invitation paths.
The small tilted Silver portrait welcomes visitors to the fictional sample;
the filled ivory demo action is primary, and the Research Group form is
secondary with a full-width outlined submit action. Set body text to 16px,
demo expectations and privacy/consent to 14px with generous line height,
input text to 16px and action labels to 15px. The form stacks email and submit
in both desktop and mobile layouts. Below 850px the two paths stack.
Preserve existing field names, notice version, consent, localized status/error
and direct-contact fallback, no-JS production behavior, and non-submitting
local-test simulation. Do not copy the concept's design-preview notice;
the founder also removed the build-generated safety notice from the
homepage. Local-test builds render the forms without live configuration, keep submission
disabled until the script initializes and simulate success/error.
A fine divider at the invitation/footer boundary uses the same content
gutters. Retain the prototype's verified no-account sample exploration and
temporary session expectations, advising against using private records.
The Silver portrait (`silver-portrait.webp`) is the founder-supplied
replacement accepted under #19.

## About — fragmentation becoming clarity

The founder approved the opening headline “Your tools shouldn’t feel older
than your records.” The page is a quiet Ivory editorial essay with art on
the left and headline on the right, no threads or puzzle-shaped pieces.

### Artwork and motion

The approved third generated artwork (blue/ochre photographic overhead
research desk, 3 December 2026) is the single master, not nineteen separately
designed collages. The outer paper field is manually masked, retaining the
fractured glass silhouette and small tips. The optimized local 1500 × 720
WebP is `about-research.webp` (212,368 bytes; SHA-256
`c97b39ccac1f1fe1c591d78c1147de3e5ca133963f6471417e415cab8eb74656`).
It is generated illustrative material, not genuine historical records.
Do not invent family connections.

Nineteen unequal oblique fracture regions sample the same image in one
coordinate system. At rest the uncut master renders directly to prevent
antialiasing seams. On desktop above 1120px, enlarge the art field to 120%
of its column. On wide screens at least 700px tall, distribute the
initial shards across the entire editorial block, with satellites above,
below and beside the copy. Relative targets follow the measured layout;
the artwork can extend outside its column but not outside the chapter.
The copy uses individual soft Ivory shields beneath the headline and
paragraphs, rather than an opaque column. Initial satellite targets that
intersect the copy are adjusted to available peripheral space. Scroll progress
translates and rotates each shard reversibly with quintic easing and 600px
additional desktop travel, completing before the sticky stage leaves the
section. Compact layouts retain their contained scatter field and
natural-flow behavior. No-JS and reduced-motion states show the assembled
composition without additional scroll travel. No scroll interception,
loop, private records or simulated product UI.

### Editorial and navigation

Use Georgia/system-ui as in the homepage, an Ivory reading surface with
Forest text in both themes, Burgundy accents, and a Cover Green closing
“Make research an art again.” with localized demo and Research Group links.
The About header uses Ivory/Forest chrome from the start through the essay,
then Cover Green/Ivory when the vision section reaches the header boundary
and throughout the footer. Reuse shared color transitions, logo/CTA contrast,
menu and scroll visibility; other pages are unaffected.

Align the three reading chapters to a consistent two-column grid. The
origins question sits beneath its headline on desktop with reduced section
padding; the philosophy introduction uses shorter copy and smaller sans-serif
type aligned with the title. The three principles and artwork remain paired;
show the full landscape artwork at its natural 1672 × 941 proportions,
vertically centered beside the principles on wider screens.
Place the vision CTAs beneath the closing headline on desktop. In stacked
layouts the question and actions follow the supporting prose in reading order.
Ground direct industry criticism in personal research experience and
rhetoric rather than quantitative competitor claims; no biography,
roadmap, pricing promises or claims of released software.

About is a real localized route. Canonical URLs, hreflang,
sitemap and shared language/navigation derive from the existing registry.
Unfinished destinations remain unlisted.

## Getting started (#32)

The founder deferred scenario writing and walkthrough validation. Both build
modes expose the bilingual `/getting-started/` and `/ru/getting-started/`
routes in the shared header and footer navigation. No additional draft gate.

Use a compact Forest introduction with an accurate session-only notice and
matching fixed Forest header with Ivory controls. Keep the hero demo action
and shared navigation; omit duplicate demo links in the tour and walkthroughs.
Remove the Quick Start eyebrow. The approved hero copy uses two paragraphs
on the left, with the optional tour and session notice grouped on the right.
Vertically center the columns and reduce hero padding. The tour path uses the
actual prototype Help and compass icons (app-shell.js and icons.js at a9d0d96).
Continue directly into the Ivory scenario section. The reading surface is
fixed Ivory with Forest text in either appearance. Each of the four journeys occupies its own full-width editorial
row with alternating art/text sides, diagonal crop, fixed scenario accents
and stacked narrow layouts. Scenario cards have no sequence numbers. The approved generated WebP illustrations are not
historical evidence or prototype captures. The approved EN/RU scenario descriptions introduce independent journeys.
Each journey ends with a static “Walkthrough coming soon” label; exact
steps and their prototype captures belong to #58 and do not block release.

## Help Center (#33)

Product-focused FAQ, not module documentation. Fixed Editorial Blue header
and compact hero, Ivory/Forest reading field, five linked categories and
20 native independent disclosures. Desktop category navigation sits beside
answers; narrow or short viewports use natural flow. Forest closing with a
single Contact action. No artwork, search, new script, service or dependency.
Use existing bilingual routes and registry, including equivalent locale
links. Keep What's new unlinked until its actual routes are implemented.
Current-demo limitations and future plans are distinct; #33 owns approved
FAQ content and scope. Release browser QA was accepted under #22.

## Contact and Legal (#35)

Contact uses the footer’s fixed Cover Green (#143B2E)/Ivory field in both appearances,
including the header, compact introduction and form. Sand field outlines, Ivory
text and submit button follow the editorial signup treatment; status
messages retain their semantic success/error colors. Contact and the
homepage omit the local-test notice while preserving mock submission
behavior.
Legal uses a fixed Ivory reading surface and Forest typography/header in
both appearances; a left-hand sticky contents navigation matching Help
Center, with the two existing privacy/license anchors. Readable sections,
Sand dividers and underlined links; contents navigation stacks on small
screens and is not sticky on short viewports. Retain the privacy and license anchors, localized notices,
and form contracts. No artwork or runtime script.
Concise legal text links to the prototype's build-generated notices. Keep
the software-license notice and map credits. See [compliance.md](compliance.md).
