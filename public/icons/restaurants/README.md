# Restaurant icons

These 66 PNG files are bundled website favicons for the shared habit/quit icon picker. McDonald's uses the existing Tabler vector, and Taco Bell keeps its existing bell vector. The full set of 68 brands, display names, source domains and stable stored IDs is in [restaurants.ts](../../../src/features/habit-icons/restaurants.ts).

Retrieved 2026-12-25 from Google's public favicon endpoint (`https://www.google.com/s2/favicons?domain=DOMAIN&sz=64`). Dairy Queen and Nando's were retrieved from DuckDuckGo's public favicon endpoint (`https://icons.duckduckgo.com/ip3/www.DOMAIN.ico`) and converted to PNG. Costa Coffee's source domain was `www.costacoffee.com`; Jack in the Box used `www.jackinthebox.com`. All other Google requests used the domain recorded in the catalog.

The marks identify their respective restaurants; they are third-party brand assets, not original habiting artwork or an endorsement. They remain separate from the project's original artwork. No restaurant or favicon service is contacted when someone opens the picker: it serves only these local, allowlisted PNGs. Unknown icon IDs and remote image URLs remain invalid in saved records and backups. No new package or runtime service is required.
