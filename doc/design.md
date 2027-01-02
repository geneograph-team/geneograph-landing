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
and the common system sans-serif fonts cover the English,
Russian and Ukrainian alphabets. Form controls inherit the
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

Run `npm run build:local` followed by `npm run serve:bin`. The local-only
showcases are at `http://127.0.0.1:8787/design-system/`,
`http://127.0.0.1:8787/ru/design-system/` and `http://127.0.0.1:8787/uk/design-system/`. The showcase is non-submitting
and excluded from production output and the sitemap. Header
placement (#14) and the product exhibition screenshots (#16) are accepted.

## Boundaries

Do not present illustrative artwork as real product UI or fictional records as
historical evidence. The founder created all landing screenshots and
illustrations; the sample project in the screenshots also contains CC0 and public-domain photographs. Preserve license, privacy and existing form
behavior.

## Shared header

The Product menu has four links: Overview, which goes to the homepage
workspace section and resets the exhibition to Build, and the three feature
stories. The homepage's own build, organize, connect and geneograph addresses
still open their panels but are not in the menu. The
header row is Product, About, Getting started and Help, linked to their
localized routes. The fictional interactive example (#discover) is linked only
from the footer, as Silver’s story. There is no Resources menu; pages are
listed in the header only once their routes exist in `build/navigation.js`.
Do not generate or link blank pages.
Desktop and mobile use the same definition. Language links retain the current
fragment when JavaScript is available and its target is still on screen; a
fragment the visitor has scrolled away from is dropped. The demo retains its locale parameter.
Homepage header and footer section links use fragment-only URLs, including
the logo and back-to-top, so the browser scrolls directly from the current
position instead of loading the page again. Links to other pages use their trailing-slash
addresses (`/about/`), which the host serves without a redirect. Smooth
scrolling to homepage sections uses their document positions with the
header hidden in either direction, rather than the measured sticky-header
offset. Silver’s story and Overview align to their section starts; outcome links
select the requested panel and align to the product section start. Gallery
tabs still switch in place. Early access targets the start of the final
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
name. A red-pink heart (`--heart`, #FF0043) to its left links to the donation page: icon only with a
hidden label on desktop, with its visible label in the mobile menu. The footer
link and the support card use the same heart (`heart.njk`) and color on every
surface. Ivory utility dropdowns, in the header and the footer, use Forest text
independently of the resolved appearance. Hover uses an underline without a background fill; only the
selected option has the pale green fill and selection check. Keyboard focus
retains a visible outline.
The full-width ivory desktop menu has a shared inner grid, two
columns of links and editorial artwork. Show the desktop menu image in their natural
1672 × 941 proportions with the caption in a separate Cover Green band below;
center the artwork card alongside the links. The card opens the demo and is
the menu's only demo link. Preserve the full image in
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

## Support card

A small corner card (`support-card.njk`, `shared/support.css` and
`shared/support.js`) invites engaged visitors to join early access or donate.
It never covers the page with an overlay or takes focus, follows the active
theme, and sits along the bottom edge on phones. Its envelope artwork is
decorative inline SVG on a green ground that stays the same in both themes;
the letter rises once when the card appears, unless motion is reduced.
Windows up to 520px tall leave the artwork out.

- Home, About, Getting started and Help only; not Contact, Legal or 404.
- Appears after 90 seconds with the site on screen, counted across pages in
  the tab, with or without input. Time in a hidden tab does not count.
- Waits for a three-second pause, and for open menus, dialogs, form fields and
  the early access section. It gives way while that section is on screen.
- Returns on the next page or reload until it is closed. Closing it or pressing
  Escape inside it hides it for that tab session. Following one of its actions or joining early access hides it
  for good. The header and footer donation links do not affect it.
- Uses browser storage only, sends nothing, and stays hidden without
  JavaScript or when storage is blocked.

## Cover and Thread

The cover and Thread follow the final concept's actual rendered typography:
Georgia/serif display and system-ui body. Like the header, this matches the
standalone concept's font fallback, and the later homepage chapters and About
use the same pairing. Both chapters use
the header's 1320px border-box grid and matching gutters. The sticky header
occupies normal flow, so cover height subtracts its measured height. Preserve
the two-line editorial headline where space permits. Russian and Ukrainian use a wider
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
(capped at 8vw on narrow screens). The motion plays by itself when
60% of the artwork is in view; scrolling starts it but never drives it. When
it has left the screen in either direction it resets at once and plays again
on return. The
crops glide together in 1.3 seconds, then a golden cord in the colors of the
One clue thread draws itself across all three in about three seconds, led by
a small light, and stays. Its path crosses the letter, loops once, passes
below the portrait's face and winds around the church tower, where a mask
hides the part behind the spire. The fine footer rule follows last. Build the
cord from layered strokes of one SVG path instead of blur filters, so it draws
smoothly. No looping, pins or sticky interval. A more generous
420px desktop band and responsive padding give the chapter room to breathe;
the green band ends immediately after its normal content padding. Reduced
motion and no JS show the assembled artwork with the finished cord.
The cover artwork remains unchanged. The new artwork is
illustrative, not a product screenshot or verified historical record.
The approved Thread artwork is stored at
`src/images/home/thread-art.webp`, resized to 1480 × 592 without other
changes.

Decorative illustrations are stored at about twice their largest displayed
width (measured up to a 1920px viewport) and keep their design aspect ratio in
`width`/`height` attributes and CSS. Prototype captures keep their original
files; they are not resized or recompressed. The cover adds 1200px and 1800px copies through `srcset`, chosen
only below the 600px layout where it is drawn at about 147vw; desktop keeps
the 2172px original. Root paths in `srcset` are made page-relative like `href`
and `src`.

Keep interface text at 12px or more, and at 13px or more when it carries
information; standalone links are at least 24px high. Body text stays within
about 75 characters per line. Below 600px the cover note also says that the
demo is best on a desktop or laptop.

## Homepage implementation

The homepage includes the cover, Thread, product exhibition, editorial
chapter, fictional photograph story and closing invitation. The editorial
chapter is a pause between the two interactive sections. Each is one partial
in `src/templates/components/home/` (`cover`, `thread`, `product`, `perspective`,
`discover`, `invitation`), with matching class names and `home.*`
translation groups; `home.css` keeps them in the same order. The exhibition's
screenshots come from one data list and a light/dark `capturePair` macro. The exhibition follows
the reference's numbered horizontal index, theme-aware neutral surface, printed
accent planes, large screenshot and adjacent story/detail/CTA column. It uses
Georgia and system-ui to match the reference rendering. Each outcome shows
founder-accepted paired Light/Dark captures of the prototype's Whiskerfield
sample (`<outcome>-<view>-light.webp` and `-dark.webp` in
`src/images/screenshots/`); the resolved appearance selects the pair. The
Russian and Ukrainian pages have their own set (`<outcome>-<view>-ru-light.webp`,
`-uk-dark.webp`) with the same framing and pixel sizes as the English one, taken
from prototype `f2a132c9`; documents and handwriting inside the sample stay
English in every language. Capture at a real 150% display scale: the canvas draws
too large when DevTools only emulates it. Connect uses Relationships as its main view and Places as
its detail. Silver’s link to Sandra Mackerelton in the Relationships capture was
added for the screenshot only: in the demo, Fiona and her daughters are an
unconfirmed branch on the canvas. The main-image caption identifies the sample project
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

## Freedom of perspective

The manifesto follows the exact reference's compact Burgundy/Ivory split
spread, using the common 1320px grid, 1.22:.82 column ratio, artwork crop
(1.55 aspect ratio and 49%/52% focal point), Georgia heading and system-ui
body. At tablet widths the artwork crop becomes closer to square; at 700px
and below the figure and copy stack. Use `geneograph-prism-of-history.webp`
for the replacement artwork. Retain `about-practice.webp` for the About
principles spread. The homepage artwork has a localized
accessible description, but no visible artwork caption, as requested by the
founder. The heading is “One family. *Many stories.*”: “perspective” belongs
to the cover, the One clue section and the footer tagline, so other headings
avoid it. Keep the message short with an italic second headline; no CTA,
sample invitation or prototype instructions. Those belong to the final
invitation. Both themes retain the fixed editorial colors.

## The Anatomy of Discovery

The fixed Editorial Blue chapter keeps the heading “One clue. *A new
perspective.*” and tells one fictional story from the Whiskerfield world:
Silver finds a 1910 photograph of Alice Hartley, a woman from his human
family, and wonders whether two cats in it belong to his cat family. The
founder approved the story and the working mockup in December 2026. It
replaced the Anna Keller example.

- “A fictional story” stands under Silver's name, apart from the instructions.
- Silver is introduced in steps: the exhibition caption names his family, the
  line under his quote says he traces both his families, and the closing
  invitation refers back to his clues and to “the rest of the Whiskerfields”.
- Silver is the narrator. His portrait introduces his line under the heading
  and his thought or hint in the viewer. Do not add status labels such as
  “Supported”. The connection stays probable: the last text says he still
  cannot prove it.
- The cats are cats, and people do not notice their society. Pawford is the
  cats' name for York. The story is about connections, never about who owns
  whom.
- The photograph, marriage record, yard map and note stand on the approved
  1672 × 941 installation, shown from row 84 to row 850. Item names, captions
  and column headings are localized text set in the item's own ink, so they
  read as part of the object. The handwriting on the record and on the back of
  the photograph is part of the image and is repeated in its alternative text,
  so Russian and Ukrainian have their own copies of both (such as
  `marriage-record-ru.webp` and `photo-back-uk.webp`), written in Segoe Script
  and, for the second line on the photograph, Segoe Print Bold.
- One golden thread runs photograph, record, yard, note and back to the
  photograph. Pointing at or focusing an item shows the two stretches that
  touch it, and the neighbours' captions change to what connects them. Each
  end has its own wording, and the stretches do not cross. There is no
  permanent thread and no required order.
- A small icon turns the photograph over. Both sides are flat at rest; depth
  exists only while it turns, because standing 3D layers sometimes vanished. People are marked with the
  GeneoGraph face frame only when pointed at (focused or tapped in the
  viewer). The cats ask “Who is this?” until the back has been read and carry
  their likely names after that; nobody is marked while the photograph is
  turned over.
- Silver's line follows what is in hand: each clue, a cat and the back of the
  photograph have their own. Then he returns to his opening line, or to his
  conclusion once the back and all three clues have been seen. He waits a
  quarter of a second, so crossing the scene does not set him off, and stays
  quiet while the viewer is open. All lines share one cell, so nothing moves.
  Out of view the story starts over, as the Thread does.
- Selecting an item opens it in a native modal viewer with its explanation and
  “Follow the thread” to the next item. After the back and all three clues
  have been seen, the photograph's text and Silver's line change to his
  conclusion. Nothing is stored between visits.

The handwriting uses fonts already on the visitor's system (Segoe Script and
Segoe Print on Windows, Bradley Hand or Noteworthy on Apple systems) with a
generic cursive fallback, as the site has no web fonts.

When the section is at most 1500px wide the scene shrinks to 91% and moves
right, so the text gets a third of the width. Below 1100px the text moves above the scene and the empty wall on the left is
cropped. Below 700px only the photograph stays in the scene; the other items
become a list with thumbnails and the viewer fills the screen. No JS shows the
still scene and every clue's text in flow. Reduced motion removes the thread's
drawing, the moving gleam and the turning animation. The script copies the
items into the list and viewer, so each is described once in
`discover.njk`; texts live in `home.discover`. The images are illustrative,
not historical evidence, and are named explicitly in the asset allowlist.

## Closing invitation

Reuse the reference's Cover Green field, geometric corner art, shared 1320px
grid, wide heading with italic second line and two unequal invitation paths.
The small tilted Silver portrait welcomes visitors to the fictional sample;
the filled ivory demo action is primary, and the early access signup, with three short benefits, is
secondary with a full-width outlined submit action. The release date sits under
the demo notes, so the signup column stays short. Set body text to 16px,
demo expectations and privacy/consent to 14px with generous line height,
input text to 16px and action labels to 15px. The form stacks email and submit
in both desktop and mobile layouts. After a signup the confirmation, Ivory
with a check mark, takes the button's place until the address is edited. Below 850px the two paths stack.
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
intersect the copy are adjusted to available peripheral space. The shards
rest scattered until the first scroll, which starts a 1.8-second assembly that
plays by itself, once. The page keeps scrolling normally and the section adds
no scroll travel. On short screens the assembly waits until half of the
artwork is visible; a page opened or restored further down shows it assembled.
Compact layouts retain their contained scatter field. No-JS and
reduced-motion states show the assembled composition. No scroll interception,
loop, private records or simulated product UI.

### Editorial and navigation

Use Georgia/system-ui as in the homepage, an Ivory reading surface with
Forest text in both themes, Burgundy accents, and a Cover Green closing
“Make research an art again.” with localized demo and early access links.
The About header uses Ivory/Forest chrome from the start through the essay,
then Cover Green/Ivory when the vision section reaches the header boundary
and throughout the footer. Reuse shared color transitions, logo/CTA contrast,
menu and scroll visibility; other pages are unaffected.

Keep type sizes in step with the homepage: 16px body text, system-ui chapter
leads up to 21px, and Georgia only for headings, the quote and the signature.

Align the three reading chapters to a consistent two-column grid. The
origins question sits beneath its headline on desktop with reduced section
padding; the philosophy introduction uses shorter copy and smaller sans-serif
type aligned with the title. The three principles and artwork remain paired;
show the full landscape artwork at its natural 1672 × 941 proportions,
vertically centered beside the principles on wider screens.
Place the vision CTAs beneath the closing headline on desktop. In stacked
layouts the question and actions follow the supporting prose in reading order.
Ground direct industry criticism in personal research experience and
rhetoric rather than quantitative competitor claims. The origins and vision
chapters are the founder's own first-person story, signed at the end of the
vision; change them only with the founder's wording. No roadmap, pricing
model or claims of released software.

About is a real localized route. Canonical URLs, hreflang,
sitemap and shared language/navigation derive from the existing registry.
Unfinished destinations remain unlisted.

## Getting started (#32)

Both build modes expose `/getting-started/` in every language, such as `/ru/getting-started/`, in the shared header and footer navigation. No additional draft gate.

Use a compact Forest introduction with an accurate session-only notice and
matching fixed Forest header with Ivory controls. Keep the hero demo action
and shared navigation; omit duplicate demo links in the tour and guides.
Remove the Quick Start eyebrow. The approved hero copy uses two paragraphs
on the left, with the optional tour and session notice grouped on the right.
Vertically center the columns and reduce hero padding. The tour path uses the
actual prototype Help and compass icons (app-shell.js and icons.js at a9d0d96).
Continue directly into the Ivory scenario section. The reading surface is
fixed Ivory with Forest text in either appearance. Each of the four scenarios occupies its own full-width editorial
row with alternating art/text sides, diagonal crop, fixed scenario accents
and stacked narrow layouts. Scenario cards have no sequence numbers. The approved generated WebP illustrations are not
historical evidence or prototype captures.
The scenario titles and descriptions are approved branding copy; keep them.

Each scenario card is a native disclosure (#58): the whole cover opens its
walkthrough, closed by default and usable without JavaScript. Inside, numbered
steps run vertically with the picture and text alternating sides like the
covers, and stack on narrow screens. Together the walkthroughs continue
Silver's story from the homepage: his two families in Family Tree, the two cats
in Albums, the canvas “The names on the back” in Geneograph, and importing the
visitor's own GEDCOM file. Keep each one in a single area of the demo and name
buttons exactly as the demo shows them.

Step pictures are real demo captures in `src/images/getting-started/steps/`:
1440 × 900 WebP, cropped close enough to read the interface at page size, with
orange outlines and arrows on what to press. Hide the Stress Test project when
capturing the projects page, and keep project names whole. Each has a
light and a dark (`-dark`) version that follows the resolved appearance, like the
homepage captures, although the page itself stays Ivory. The Russian (`-ru`) and
Ukrainian (`-uk`) sets keep button names matching the text. The English and
Russian pictures and steps were checked against prototype `2f1e8057`, the
Ukrainian ones against `c6c9f115`; check every language again when the sample project or those screens change.

## Help Center (#33)

Product-focused FAQ, not module documentation. Fixed Editorial Blue header
and compact hero, Ivory/Forest reading field, five linked categories and
20 native independent disclosures. Desktop category navigation sits beside
answers; narrow or short viewports use natural flow. Forest closing with a
single Contact action. No artwork, search, new script, service or dependency.
Use existing localized routes and registry, including equivalent locale
links. Keep What's new unlinked until its actual routes are implemented.
Current-demo limitations and future plans are distinct; #33 owns approved
FAQ content and scope. Release browser QA was accepted under #22.

## Feature stories

Three pages explain one idea each, for people arriving from a search:
`/family-tree-charts/`, `/organize-genealogy-research/` and
`/ai-genealogy-software/`, in every language. They are in the Product menu and
under Product in the footer, and link to each other at the end.

They share `src/shared/story.css`, `src/shared/story.js` and the macros in
`src/templates/components/story.njk`. Like About, they keep fixed editorial
colors in either appearance. Charts opens on Cover Green, research on Ivory
and AI agents on Editorial Blue.

- Write the idea and what it means for a family, not a technical description.
  Captions do not repeat what the picture shows.
- Do not name competitors or claim to be the best, first or only program.
- Say that AI makes research faster, not simpler, and that the researcher
  checks the facts. AI features are off until an agent is connected.
- Pictures are in `src/images/stories/` and open in a viewer with a full-size
  option. The app pictures are in English in every language.

## Not found

One Editorial Blue field in both appearances, with a matching header: the
plain heading, one sentence in the site's voice, links to the homepage and the
Help Center, and the “See things differently” artwork as decoration. The
footer stays at the bottom of tall screens. All addresses are root-relative,
because the page answers missing addresses at any depth.

## Contact and Legal (#35)

Contact uses the footer’s fixed Cover Green (#143B2E)/Ivory field in both appearances,
including the header, compact introduction and form. Sand field outlines, Ivory
text and submit button follow the editorial signup treatment. Required fields
carry an asterisk explained above the form, and a list of topics replaces a
free-text subject; the chosen topic becomes the email subject. After sending,
the button reads “Sent” in outline for five seconds and the confirmation stays
beside it. Error messages retain their semantic color. Contact and the
homepage omit the local-test notice while preserving mock submission
behavior.
Legal uses a fixed Ivory reading surface and Forest typography/header in
both appearances; a left-hand sticky contents navigation matching Help
Center, with the two existing privacy/license anchors. Readable sections,
Sand dividers and underlined links; contents navigation stacks on small
screens and is not sticky on short viewports. Retain the privacy and license anchors, localized notices,
and form contracts. No artwork or runtime script.
Concise legal text links to the prototype's build-generated notices. Keep
the software-license notice, the note on AI-generated images and map
credits.
