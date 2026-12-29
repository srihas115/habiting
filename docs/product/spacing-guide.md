# Spacing guide for habiting

Use this checklist when reviewing layouts or changing spacing. Follow the [design system](../../DESIGN.md#4-spacing-radius-elevation--z-index) for token values and accessibility requirements. Reuse existing tokens and check the affected screens at narrow and wide widths.

The original prompt below is a template for a full audit. Its project-wide scope and approval step apply when the user requests that workflow.

## Source document

[Your App Isn't Ugly, Your Gaps Are Random: The Spacing Rules + Prompt](https://docs.google.com/document/d/19sAjMLaAJcZ7tZgEJCH5B69bx5iG_7dr_ER3HTmsp50/edit)

These are the 5 spacing rules from the video, 4 more that pros use, and a prompt that fixes the spacing on every screen of your app.

Want help getting users for your app? That's what my agency does: workwithpars.com

### The 5 spacing rules

1. One scale. Pick one spacing scale and only use numbers from it: 4, 8, 12, 16, 24, 32 (add 48 and 64 for big sections). No more 13, 19, or 27.
2. Group close. Things that belong together sit closer together. The gap inside a group (a title and its subtitle) is always smaller than the gap between groups (one card and the next).
3. 3 sizes max. Use 3 spacing sizes per screen at most, for example 8 inside groups, 16 between items, and 32 between sections.
4. Pad big text. Bigger text gets more space around it. A large title needs more room above it than body text does.
5. Snap to 8. Snap every gap, padding, and size to multiples of 8, and use 4 only for tight spots like an icon next to a label.

### 4 more rules most apps miss

1. Same side margins on every screen. Pick one screen edge margin (16 or 24) and use it everywhere, so content doesn't jump left and right between screens.
2. Tap targets of at least 44. Buttons and icons need a tap area of at least 44 by 44 points on iPhone (48dp on Android), even when the icon itself is smaller.
3. Respect the safe areas. Nothing important under the notch, the Dynamic Island, or the home indicator.
4. Line height on the grid too. Set line heights that land on the 4 point grid (for example 16pt text on a 24pt line), so text lines up with everything else.

### The prompt

Paste this into Claude Code or Cursor with your project open:

Act as a senior product designer and front-end engineer who builds design systems for apps with millions of users.

I want you to fix the spacing on every screen of my app using the rules below, so it looks clean and intentional instead of random.

Why this matters: Most apps that feel "off" don't have a color or font problem. They have random gaps: 13 here, 19 there, 27 somewhere else. Consistent spacing is the cheapest way to make an app look like a designer made it.

Your goal is to replace every random spacing value with a small, consistent scale, and make the spacing show what belongs together.

#### Step 1: Audit my spacing

Tell me my framework and styling setup (SwiftUI, React Native, Expo, NativeWind, Tailwind, Flutter, CSS). Find every margin, padding, gap, and fixed height or width in the code. List every unique value and how often it's used, and flag every value that isn't on the scale.

#### Step 2: Check these 9 rules on every screen

1. One scale: Only 4, 8, 12, 16, 24, 32, 48, 64.
2. Group close: Gaps inside a group are smaller than gaps between groups.
3. 3 sizes max: No more than 3 spacing sizes per screen.
4. Pad big text: Large titles get more space above them than below them, and more than body text.
5. Snap to 8: Every value is a multiple of 8, or 4 for tight spots.
6. Same side margins: One screen edge margin on every screen.
7. Tap targets: Every tappable thing is at least 44 by 44 points (48dp on Android).
8. Safe areas: Nothing important under the notch, Dynamic Island, or home indicator.
9. Line height: Line heights land on the 4 point grid.

#### Instructions

1. Create one spacing file (tokens or theme) with named values like xs = 4, sm = 8, md = 16, lg = 24, xl = 32, and replace every hard-coded number with a token.
2. If my project uses Tailwind or NativeWind, set the scale in the config so only these values are allowed.
3. Don't change my colors, fonts, copy, or features. Only spacing and sizes.
4. Do not modify my code until I approve the plan.

#### Required Output

1. The spacing audit: every value found, how often, and which are off the scale.
2. For each of the 9 rules: Status (PASS / FAIL / PARTLY), Where (screens and components), and Fix.
3. The new spacing tokens file.
4. The code changes, screen by screen.
5. A before and after description of my 3 most important screens.

Your app isn't ugly. Make the gaps make sense.
