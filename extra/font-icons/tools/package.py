"""Package the source and verified distribution, omitting temporary work."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
icons = json.loads((root / "icons.json").read_text(encoding="utf-8"))["icons"]
pairs = [[i["id"], i["hex"]] for i in icons]
if pairs != json.loads((root / "tools/assignments.lock.json").read_text(encoding="utf-8")):
    raise ValueError("Check and lock the new assignments first.")
files = [root / name for name in ["README.md","AGENTS.md","requirements.txt","icons.json"]]
files += sorted((root / "src").glob("*.template.*"))
files += [root / "src" / ext / (i["id"]+"."+ext) for i in icons for ext in ("svg","png")]
files += [root / "tools" / name for name in ["build.mjs","font.py","crop.mjs","add.mjs",
                                            "lock.mjs","package.py","assignments.lock.json"]]
files += [root / "dist" / name for name in ["GameIcons.woff2","GameIcons.woff","References.webp",
          "FontOnly.css","GameIcons.css","GameIcons-Help.wiki","Mapping.csv","Preview.html","icons.mjs"]]
path = root / f"GameIcons-{len(icons)}.zip"
with ZipFile(path,"w",compression=ZIP_DEFLATED,compresslevel=9) as z:
    for f in files:
        z.write(f,f.relative_to(root).as_posix())
with ZipFile(path) as z:
    if z.testzip() is not None:
        raise ValueError("ZIP verification failed")
print(path.name,len(files),"files")
