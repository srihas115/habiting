# Custom iOS dock icons

Optional `1024×1024` PNG and SVG variants of the habiting arrow mark designed for iOS Home Screen **Customize → Dark** mode (where Safari web clips are auto-darkened to white-on-dark instead of keeping a green glyph).

- `habiting-arrow-dark-ios-green.{svg,png}` — `#4ee064` → `#31c74b` → `#20b038` gradient arrow with subtle glow on `#1f1f1f` → `#0f0f0f` (matches iOS Phone & Messages dark icons).
- `habiting-arrow-dark-bright-green.{svg,png}` — flat `#05d859` arrow with subtle glow on `#1f1f1f` → `#0f0f0f` (matches WhatsApp dark icon).
- `habiting-arrow-solid-ios-green.{svg,png}` — white arrow on solid `#4ee064` → `#20b038` gradient background (for Light mode).

These files are standalone assets and do not replace the default app icon ([home-screen-icon.svg](../../home-screen-icon.svg)) or change app runtime behavior. To use one on iPhone, save the PNG to **Photos**, create an **Open URL** shortcut to `https://habiting.vercel.app/habits`, and choose **Add to Home Screen** with that image.
