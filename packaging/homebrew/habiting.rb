# Template Homebrew Cask for HabitingMac.
# To publish:
#   1. Run ./scripts/build-macos-release.sh (ideally signed & notarized).
#   2. Upload dist/macos/HabitingMac.zip to a GitHub Release tag (e.g. v0.1.0).
#   3. Copy this file to Casks/habiting.rb in a tap repo named
#      https://github.com/srihas115/homebrew-habiting
#   4. Replace `version` and `sha256` with the real values from step 1.
# Users can then install with:
#   brew install --cask srihas115/habiting/habiting

cask "habiting" do
  version "REPLACE_WITH_VERSION"
  sha256 "REPLACE_WITH_SHA256"

  url "https://github.com/srihas115/habiting/releases/download/v#{version}/HabitingMac.zip"
  name "habiting"
  desc "Calm daily habit and quit tracker"
  homepage "https://github.com/srihas115/habiting"

  depends_on macos: ">= :sonoma"

  app "HabitingMac.app"

  zap trash: [
    "~/Library/Preferences/app.habiting.macos.plist",
  ]
end
