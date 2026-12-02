# GeneoGraph Landing

## Architecture

The current English/Russian landing is a plain static site deployed through
GitHub Pages. Open `src/index.html` locally for the existing site.

[Approved architecture and migration plan](doc/architecture.md) describes the
staged Cloudflare Workers, Eleventy and i18next foundation and conventions
aligned with the prototype. These changes are planned, not implemented yet.
See [product positioning](PRODUCT.md), [design guidance](DESIGN.md) and
[agent guidelines](AGENTS.md) for their respective responsibilities.

## License

First-party website software remains licensed under GNU GPL 3; see
[LICENSE.txt](LICENSE.txt). Third-party components and assets retain their
applicable terms; this does not alter existing grants or confer rights in
third-party material.

The deployed site exposes [licenses and credits](src/legal.html#licenses)
and the [GPL text](src/LICENSE.txt). Manrope is distributed under the
[SIL Open Font License 1.1](src/fonts/OFL.txt).
Keep the deployed GPL text byte-identical to the root license.
See [compliance review and outstanding confirmations](COMPLIANCE.md).
