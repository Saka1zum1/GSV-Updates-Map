"""Run from the map root. Keep photographic assets local; refuse duplicate media."""
from hashlib import sha256
from pathlib import Path
import json
import sys
from PIL import Image, ImageOps

root = Path("public/assets/yir")
content = Path("src/content/year-in-review/2026")
if len(sys.argv) > 1:
    with Image.open(sys.argv[1]) as cover:
        cover.convert("RGB").save(root / "road.webp", quality=92)

seen = []
credits = json.loads((root / "places/credits.json").read_text(encoding="utf8"))
for path in [root / "road.webp", *(root / "places" / credit["file"] for credit in credits)]:
    with Image.open(path) as image:
        pixels = ImageOps.grayscale(image.resize((12, 12))).tobytes()
        if any(sum(abs(a - b) for a, b in zip(pixels, other)) / len(pixels) < 5 for other in seen):
            raise ValueError(f"Possible duplicate: {path}")
        seen.append(pixels)
        print(path.name, image.size, path.stat().st_size, sha256(path.read_bytes()).hexdigest()[:12])
if len({entry["url"] for entry in credits}) != len(credits):
    raise ValueError("Repeated image source")
(content / "photographs.json").write_text(json.dumps(credits, indent=2, ensure_ascii=False), encoding="utf8")
