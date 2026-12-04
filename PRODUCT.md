# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary early users are serious amateur genealogists and advanced hobbyists organizing complex family-history research. Professional genealogists, family archivists, historical researchers and genealogy storytellers are secondary audiences.

## Product Purpose

GeneoGraph is an early-stage genealogy research workspace. It brings a family tree, people profiles, photographs, files, sources, notes, places and visual research into one connected project. The landing page's primary conversion is an open of the interactive prototype.

## Positioning

Different parts of genealogy research have proper homes but behave like one connected project. GeneoGraph is broader than a family-tree editor or a diagram tool: researchers can build the family structure, organize research material, reconnect it through people and places, then visualize it with Geneograph. It is not another large online record database.

## Operating Context

Researchers often work across a family tree, scans, photographs, notes, spreadsheets and unresolved questions. Geneograph is the free-form visual board for arranging this material and exploring relationships, including tentative ones.

## Capabilities and Constraints

- Product/company capitalization: **GeneoGraph**. Board/workspace capitalization: **Geneograph**.
- The interactive application is a prototype, not a finished production product. The landing should not present planned capabilities as shipped.
- The landing is a static site hosted on Cloudflare Workers Static Assets. Its demo CTA points to `https://geneograph-team.github.io/geneograph-prototype/`. The [approved architecture](doc/architecture.md) keeps the prototype capabilities and hosting independent.
- Local-first desktop projects (Windows, macOS and Linux), offline/account-independent core functionality, portable data with import/export beyond GEDCOM, and optional online services are product direction, not a claim of completed functionality. Mobile support is a longer-term direction.
- Optional future AI integrations should enable the user's chosen assistant to work with research under user-controlled access; GeneoGraph remains usable without AI. No specific integration, provider or delivery-date promise. Public FAQ excludes pricing, business model and open-source strategy.
- Family Tree and People, Archive and Albums and Notes, connected records, and Geneograph are the four primary landing outcomes: Build, Organize, Connect, Visualize.
- Geneograph supports flexible presentation and advanced investigation. Hypothesis work is a differentiator, not the main acquisition message.

## Brand Commitments

Keep the current charcoal and green legacy edition until release. The approved redesign uses The Art of Discovery: expressive editorial typography and fixed mineral-color fields alongside prototype-aligned UI colors. Show meaningful genealogical relationships rather than fake dashboards or generic startup motifs.

## Evidence on Hand

The separate GeneoGraph prototype is available read-only at `E:\Geneograph\Concept\geneograph-prototype`. The landing uses optimized captures of the public prototype's Whiskerfield sample project. Silver Whiskerfield, Luna Purrington, their Meowbridge marriage record, photograph and note are recurring example records. These are prototype sample data, not historical records or customer work. The prior Bennett–Carter illustrative landing is retained in the non-deployed `design-backups/bennett-carter/` directory.

## Product Principles

1. Show the whole genealogy workspace before zooming into individual modules.
2. Give different research material dedicated places while keeping it connected to people and places.
3. Reuse linked genealogy information in visual work, with hypotheses visibly distinct from conclusions.
4. Distinguish current prototype behavior from product direction.

## Accessibility & Inclusion

Maintain semantic headings, keyboard focus, native links and controls, legible contrast, reduced-motion support, and non-color labels for uncertain relationship states.
