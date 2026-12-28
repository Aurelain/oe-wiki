# Maintaining GameIcons

Start here when the wiki editor supplies a new game icon. The current ZIP contains all the files needed to rebuild existing glyphs. Do not fetch artwork or require the original chat. Use the new inputs the editor supplies.

## Quick path

Work in a fresh copy. Use Node.js 18 or newer, ImageMagick 7 with WebP support, and Python 3.10+ with FontTools and Brotli. No npm dependencies are needed. Use pip to install the Python dependencies and run the verification command.

```sh
python3 -m pip install -r requirements.txt
node tools/build.mjs --check
```

The scripts call python3 (python on Windows) and magick. Set PYTHON or MAGICK to override the executable. With different encoder versions, a valid rebuild may differ byte-for-byte from the shipped output. If this happens, keep the old copy, build cleanly, run the check again and compare the mappings and rendered glyphs.

1. Establish the exact case-sensitive game ID, for example NEW for [icon:NEW]. Use a distinct transparent PNG with a centered icon and the original margins. If you have only an atlas, see below.
2. Run **one** of the commands below. The helper adds the next unreserved code point, writes the source pair, updates icons.json and runs the generator. It rejects duplicate IDs.

```sh
node tools/add.mjs NEW /path/to/NEW.png
node tools/add.mjs NEW /path/to/NEW.png /path/to/clean.svg
```

3. Open dist/Preview.html. Check the new row against the original at normal inline size and at high zoom. The PNG-only option traces transparency. Inspect interior holes and thin strokes. If a graphic is opaque, shaded or multicolored, prepare a monochrome SVG by hand. Keep the PNG as the independent reference. Edit src/svg/NEW.svg and rebuild after any corrections.
4. Review the diff, run the checks below and deliver a refreshed ZIP. Keep the previous package available for comparison.

## Atlas input

For an unrotated Unity atlas on a regular grid, crop the reference before adding the icon.

```sh
node tools/crop.mjs /path/to/NEW.json /path/to/atlas.webp NEW.png
```

The default cell size is 32. Pass a different cell size as the fourth argument if needed. Read the reported m_Name and texture reference and confirm the crop visually. AssetRipper image filenames may not match the sprite names. Delete or move the temporary crop out of the source tree after import.

The original 192 × 224 image matched the texture in resources.assets with Path ID 12312. A new game build may change that ID or move cells. Match m_RD.m_Texture in the new JSONs, then check the current image size, orientation and a few known sprites. The crop helper converts the center of m_RD.m_TextureRect from bottom-left coordinates to top-left image coordinates and takes the whole cell, preserving padding. It rejects unfamiliar packing. Do not use the physics polygon or triangle mesh as artwork. For a different packing layout, extract a verified reference PNG separately.

## Source and compatibility

- The editable mapping is icons.json. Each active entry has an uppercase ID, a four-digit private-use hex value and optional original crop metadata. Existing source.left and source.top values refer to the original WebP. The reference sheet in dist is repacked on every build.
- tools/assignments.lock.json protects the released prefix. Keep existing pairs unchanged. After testing, append the newly released pairs to the lock using the command below. Preserve reserved ranges. The first available code after this release is U+E028.
- Keep a square SVG viewBox, ideally 0 0 512 512. Use flat, closed, filled paths, with opposite winding for holes. Expand strokes and flatten transforms. No groups, raster data, effects, CSS or masks. Use uppercase IDs with letters, digits and underscores. If a new ID needs different syntax, explicitly adjust validation, escaping and token tests before importing.
- The font has 1024 units per em, an advance of 1024, an ascender of 832 and a descender of −192. Only private-use characters are mapped. Normal text uses the skin's fallback fonts. Do not change the existing metrics or add ligatures.
- Edit the templates in src for wording, selectors and styles. dist is generated. Adding an icon updates both fonts, both stylesheets, the reference sheet, the JS module, the CSV, the Help markup and the offline proof together.

## Release checklist

```sh
node tools/build.mjs
node tools/build.mjs --check
```

The build checks both font maps, all glyph coordinates, advances, every reference tile, the embedded assets and JS replacement behavior. The check command also rebuilds in a temporary directory and compares the resulting bytes. Review the Help table for a single live glyph, reference image, source entity and token per ID. Compare old glyphs with the previous version. Verify an unmapped token stays readable. Do not publish changes to the wiki unless requested.

After reviewing all changes, record the approved assignments and make the next package.

```sh
node tools/lock.mjs
node tools/build.mjs --check
python3 tools/package.py
```

Return the new ZIP, dist/GameIcons.css and dist/GameIcons-Help.wiki. Include the assigned code, any approximation and test results. The owner should retain the new ZIP for the next update.
