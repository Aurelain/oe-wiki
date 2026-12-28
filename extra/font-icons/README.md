# Game icons for MediaWiki

Open **dist/Preview.html** in a browser to compare the live font with the original images. It runs offline. The ZIP is also the source package for the next update.

## Install this version

1. Replace the previous GameIcons CSS in MediaWiki:Common.css with **dist/GameIcons.css**. If the wiki already has a custom font stack, preserve it after "GameIcons". Test in your personal common.css first if you prefer. This stylesheet covers normal rendered article text and the existing game-description class. Elements that set their own font may need their own selector.
2. Paste **dist/GameIcons-Help.wiki** into the Help page using the source editor. The first column pairs each live character with its copyable wikitext. The middle column uses an independent image cut from the game atlas. The last column shows the original token.
3. Preview the page. Confirm that the swords, bent leg and person in the first, fourth and last rows match their images. Check a normal text paragraph too. A separate font or image upload is unnecessary. The site must allow data URLs for fonts and images.
4. Use **dist/icons.mjs** in the existing importer if you want to translate the tokens before storing or displaying text. No browser script is required.

```js
import { replaceIcons } from './dist/icons.mjs';
const description = replaceIcons('+1 [icon:SPD] Speed');
```

The function replaces only known tokens. It preserves everything else, including unknown IDs. It does not interpret other game formatting or sanitize wiki markup. Keep readable labels alongside icons.

## Upgrading from the larger set

This release contains 24 icons from ATK (U+E001) through UNIT (U+E018). All retained assignments are unchanged. The old U+E019–U+E027 positions stay unassigned to prevent a stored character from changing meaning. If old Cargo data contains those characters, regenerate the affected descriptions from the source tokens or replace them with text before switching. The new importer leaves unsupported tokens intact.

## Files and troubleshooting

- **dist/GameIcons.css** includes the WOFF2 and the Help reference sheet. Use this file for the complete installation.
- **dist/FontOnly.css** is a smaller alternative for deployments without the Help table. Use just one stylesheet.
- **dist/GameIcons.woff2**, **dist/GameIcons.woff** and **dist/References.webp** are standalone assets. If data URLs are blocked, upload the relevant files through an approved wiki or asset host. Replace the corresponding URLs in the CSS with their direct file URLs. Keep the image sheet at its original dimensions and use the matching font format.
- **dist/Mapping.csv** lists the identifiers, code points, wikitext and original top-left cell coordinates.
- **src/svg/** holds editable monochrome paths. **src/png/** holds the original 32 × 32 reference tiles. The SVGs were traced from the atlas and some curves were cleaned up by hand.
- **icons.json** is the editable mapping. **AGENTS.md** explains how to add icons, check the results and return a new package.

## Next update

Give an agent the complete ZIP and either a transparent PNG, a prepared SVG plus a reference PNG, or the new sprite JSON plus the matching atlas. Include this message with the actual game token in place of NEW.

> Read AGENTS.md. Add [icon:NEW] using the supplied artwork. Preserve all released assignments, check the rendered glyph against the original, rebuild the font and Help page, and return the updated source ZIP, stylesheet and Help wikitext. Tell me the new code point and any visual compromises.
