# habiting — INITIAL PRODUCT REQUIREMENTS AND DEVELOPMENT ROADMAP

Historical specification: the current five-phase plan is maintained in [ROADMAP.md](../../ROADMAP.md). Later owner instructions may modify proposals here; see the roadmap for active scope, status and unresolved monetization/sharing decisions. The initial phase numbers and old documentation filenames below are preserved as historical context.

## 1. PROJECT OVERVIEW

I want you to help me build a cross-platform habit tracker and addiction-quitting application. The working name of the application is habiting, although the name and branding should be easy to change later.

The application should help users improve their lives through two complementary activities:

1. Building and maintaining positive daily habits.
2. Breaking unwanted habits and tracking abstinence streaks.

The central philosophy of this application is:

"Make progress visible. Make progress rewarding. Make perfection optional."

I often struggle with maintaining habits because the rewards associated with productive activities are delayed. Even when I consciously understand that small actions contribute to a larger goal, those actions may not feel rewarding enough in the moment.

For example, reading one page of a book may not feel especially rewarding compared to scrolling on social media. However, reading one page is still meaningful progress toward a daily reading goal.

I want this application to shorten that feedback loop by making every small achievement immediately visible and rewarding.

The product should emphasize consistency, incremental improvement, and positive reinforcement rather than perfection, guilt, or punishment.

Do not attempt to build the entire final product in one development cycle. Follow the phased development roadmap provided below.


## 2. EXISTING REFERENCES

I previously built a daily streak tracker:

GitHub:
https://github.com/srihas115/daily-streak-counter

It contains functionality related to daily check-ins, streak tracking, milestones, personal records, time zones, and persistent storage.

Review this repository for relevant implementation ideas when access is available, but do not modify the existing repository. Create a new, independent project.

I also have an interactive mockup of the intended application:

https://momentum-habits-srihas.sleek-duck-5426.chatgpt.site

Use the mockup as a reference for the intended functionality, interface structure, and general design direction when accessible.

The mockup is not a production application. Replace its browser-local persistence with a properly authenticated, multi-user backend when reaching the appropriate development phase.


## 3. PRODUCT PRINCIPLES

Follow these principles throughout development:

- Consistency over perfection.
- Incremental progress deserves recognition.
- A setback does not erase previous progress.
- The interface should be simple, calming, and distraction-free.
- Privacy and security must be fundamental features.
- The user should own their data.
- The application should require as little effort as possible to use.
- Avoid unnecessary friction when recording progress.
- Avoid manipulative engagement patterns.
- Avoid guilt-inducing or shame-based messages.
- Do not use randomized rewards, artificial urgency, or notification spam.
- Implement features gradually and validate each feature with real users.

This should be a self-improvement application that users can open multiple times throughout the day, record their progress in seconds, and leave.


## 4. SUPPORTED PLATFORMS

### Initial release

Build a responsive web application that works well on:

- Desktop browsers.
- Laptop browsers.
- Mobile browsers.
- Tablets.

Mobile web must not simply be a scaled-down desktop experience. It should have a thoughtfully designed mobile interface with appropriately sized touch targets and mobile-friendly navigation.

### Progressive Web App

After the core website is stable, make the website installable as a Progressive Web App where supported.

Potential capabilities:

- Home screen installation.
- Standalone application appearance.
- Appropriate app icons and manifest.
- Offline application shell.
- Carefully implemented offline progress logging.
- Optional notifications where supported.

Private user data must not be accidentally exposed through shared caches or persistent offline storage.

### Future native applications

Eventually develop native applications for:

- iOS.
- Android.

Use React Native and Expo so that the native mobile applications can share TypeScript types, domain logic, validation, and API clients with the web application.

Do not build native apps before validating the mobile website with real users.

All platforms should eventually synchronize through the same backend and use the same user account and data.


## 5. APPLICATION NAVIGATION

The application should have four primary sections:

1. Habits
2. Quit
3. Progress
4. Profile

### Desktop navigation

Use a clean sidebar with:

- Application logo and name.
- Habits.
- Quit.
- Progress.
- Profile.
- Optional settings access.

### Mobile navigation

Use a fixed bottom navigation bar containing:

- Habits
- Quit
- Progress
- Profile

Use simple, recognizable icons alongside text labels.

Do not unnecessarily add additional primary navigation tabs.

The Habits and Quit sections must remain separate because they represent fundamentally different types of self-improvement.


## 6. HABITS SECTION

The Habits section is responsible for tracking positive daily behaviors.

### 6.1 Dashboard

The dashboard should display:

- Current date.
- Overall daily completion percentage.
- Number of fully completed habits.
- Total number of active habits.
- Daily progress bar or circular progress indicator.
- List of today's habits.
- Individual progress for each habit.
- Button to create a new habit.
- Optional quick overview of recent performance.

The daily percentage should be the most prominent metric.

Example:

Today's progress: 72.5%
6 of 10 daily goals completed

The percentage and number of fully completed goals are separate metrics.


### 6.2 Habit types

Users must be able to create two main types of habits.

TYPE A — BOOLEAN / CHECKBOX HABITS

Examples:

- Go to the gym.
- Make my bed.
- Journal.
- Complete my morning routine.
- Meditate.

These habits can be marked as completed or incomplete.

A checkbox should toggle between:

- 0% complete.
- 100% complete.

Allow users to uncheck a habit if they made a mistake.

TYPE B — COUNTER HABITS

Examples:

- Drink three bottles of water.
- Read ten pages.
- Practice coding for thirty minutes.
- Complete five practice problems.

These habits have:

- A configurable daily target.
- An optional measurement unit.
- A current progress count.
- A plus button.
- A minus button.
- An individual progress indicator.

Example:

Drink water

1 / 3 bottles

[-] 1 [+]

Pressing the plus button increments the counter.
Pressing the minus button decrements the counter.

The counter must never go below zero.

The counter must never exceed the daily target.

Once the target is reached:

- Mark the habit as completed.
- Disable or gray out the plus button.
- Display a completed state.
- Trigger a small celebration animation if enabled.
- Continue allowing the minus button for corrections.

If progress is reduced below the target, the habit should return to an incomplete state.


### 6.3 Creating and managing habits

A user should be able to create a habit with:

- Habit name.
- Optional description.
- Icon or emoji.
- Optional color.
- Tracking type.
- Daily target, if applicable.
- Measurement unit, if applicable.
- Optional reminder settings in a later phase.

Users should also be able to:

- Edit habits.
- Reorder habits.
- Archive habits.
- Restore archived habits when appropriate.
- Permanently delete habits after confirmation.

Archiving should be the preferred approach when the user simply wants to stop tracking a habit because historical progress should remain available.

For the initial release, habits are daily. Support more advanced schedules only after the daily tracking experience is stable.

Potential later scheduling options include:

- Specific weekdays.
- Weekdays only.
- Weekends only.
- N times per week.

Do not introduce these scheduling options into the first MVP unless necessary.


## 7. INCREMENTAL PROGRESS ALGORITHM

THIS IS ONE OF THE MOST IMPORTANT FEATURES OF THE ENTIRE APPLICATION.

Do not calculate the overall daily percentage based exclusively on the number of fully completed habits.

Every individual increment must contribute proportionally toward the daily completion score.

By default, every active habit has equal weight.

For each habit:

individual_progress = current_progress / daily_target

Clamp the result between 0 and 1.

For checkbox habits:

- Unchecked = 0.
- Checked = 1.

Overall daily completion:

daily_score = (
    sum of individual progress across all scheduled habits
    / number of scheduled habits
) * 100

Example:

The user has four daily habits:

1. Drink three bottles of water.
2. Read ten pages.
3. Go to the gym.
4. Meditate.

Each habit is worth 25 percentage points toward the daily score.

Suppose the user has:

Drink water: 2 / 3
Reading: 9 / 10
Gym: Completed
Meditation: Not completed

The contributions are:

Water: (2 / 3) * 25 = 16.6667%
Reading: (9 / 10) * 25 = 22.5%
Gym: 25%
Meditation: 0%

Total daily score:

64.1667%, displayed as approximately 64.17%.

When the user reads one additional page:

Reading increases from 9 / 10 to 10 / 10.
The daily score increases by 2.5 percentage points.
The new daily score is approximately 66.67%.

The daily score must NOT jump by 25 percentage points just because the reading habit reached its target.

Each page, bottle, minute, repetition, or other tracked increment deserves proportional credit.

Additional requirements:

- Update the displayed overall percentage immediately.
- Animate the progress indicator smoothly.
- Optionally show a small floating "+2.5%" feedback message.
- Apply the same proportional calculation when decrementing.
- Use precise underlying calculations.
- Round only for display purposes.
- Avoid cumulative rounding errors.
- Ensure the score is always between 0% and 100%.
- If no habits are scheduled, show an appropriate empty state.

Initially, all habits should have equal weight.

Custom habit weighting could be introduced later, but should not complicate the MVP.


## 8. POSITIVE REINFORCEMENT AND ANIMATIONS

The application should make small accomplishments feel satisfying.

Implement subtle, tasteful feedback mechanisms:

### Incrementing a habit

- Smooth progress bar animation.
- Animated percentage change.
- Optional green floating percentage increment.
- Optional subtle haptic feedback on supported devices.

### Completing a habit

- Small confetti animation.
- Satisfying completion state.
- Optional short sound effect.
- Optional haptic feedback.

### Completing all daily habits

- Larger celebration animation.
- Positive congratulatory message.
- Achievement state for the completed day.

### Reaching a streak milestone

- Milestone animation.
- Personal record recognition.
- Optional achievement badge.

### Long-term improvements

Potentially notify users when:

- Their weekly consistency improves.
- They reach a new personal best.
- They complete a meaningful number of habits.
- Their recent progress improves compared with earlier periods.

Avoid overwhelming users with animations.

Animations should be short, pleasant, and unobtrusive. They must not delay interaction.

Prevent repeated celebration abuse when a user repeatedly toggles a habit between complete and incomplete.

Provide settings to enable or disable:

- Confetti.
- Sound effects.
- Haptic feedback.
- Achievement notifications.

Respect system-level reduced-motion preferences.

Sound should be disabled by default.


## 9. DAILY RESET AND TIME ZONES

Every habit must reset at midnight according to the user's configured time zone.

At the start of a new day:

- All checkbox habits become unchecked.
- All counters return to zero.
- The daily completion score returns to zero.
- Previous progress remains available in historical analytics.

Do not implement daily resets by deleting or overwriting yesterday's data.

Instead, store progress records associated with a specific calendar date and user.

The current day's progress should be derived from that date's records.

Use IANA time zone identifiers, for example:

America/Chicago
America/New_York
Asia/Kolkata

Use UTC timestamps for actual events and explicitly defined local calendar dates for daily tracking.

Handle:

- Midnight while the application is open.
- Reopening the application the next morning.
- Devices being offline overnight.
- Daylight saving time.
- Travel between different time zones.
- User-controlled time zone changes.
- Concurrent updates from multiple devices.

Important:

Changing the user's time zone must not silently rewrite, duplicate, or delete historical records.

Document the policy for time zone changes. Prefer treating historical calendar dates as immutable once recorded.

A scheduled cron job should not be required to physically reset every user's habits at midnight. Derive the correct current-day state from the user's date and time zone.


## 10. QUIT SECTION

The Quit section tracks behaviors that the user wants to avoid or reduce.

Examples:

- Mindless social media scrolling.
- Unplanned gaming.
- Nicotine use.
- Late-night screen time.
- Other user-defined unwanted behaviors.

The user should be able to create independent streaks.

Each streak should have:

- Name.
- Optional description.
- Icon or emoji.
- Start date and time.
- Tracking mode.
- Current streak.
- Longest streak.
- Next milestone.
- Historical reset records.
- Optional personal motivation or notes.

Do not require the user to disclose why they are tracking a particular behavior.

Keep streak information private by default.


### 10.1 AUTOMATIC TRACKING MODE

When creating a streak, the user can choose automatic tracking.

An automatic streak:

- Starts from the configured start date/time.
- Increases automatically as time passes.
- Does not require manual daily confirmation.
- Continues until the user manually logs a reset.

Example:

I create a streak for avoiding mindless scrolling.

If I do not log a reset for fourteen days, the application should show a fourteen-day streak.

The timer may optionally display:

- Days.
- Hours.
- Minutes.
- Seconds.

The primary streak display should remain simple.

Define and document whether the primary count reflects completed local calendar days or completed 24-hour periods. Prefer local calendar-day streaks for consistency with the rest of the application, with an optional elapsed-time detail.

Automatic streaks assume the user is on track unless a reset is reported. They do not represent independently verified abstinence.


### 10.2 MANUAL DAILY CHECK-IN MODE

Alternatively, the user can create a streak requiring daily check-ins.

For a manual streak:

- The user explicitly confirms that they successfully avoided the behavior that day.
- A successful check-in increments the streak.
- The check-in button becomes disabled after confirmation.
- Only one successful check-in can count per calendar day.
- Missing a complete calendar day breaks the consecutive streak.
- Historical successful check-ins remain recorded.

A pending check-in for the current day should not immediately break the previous streak.

Wait until the day has ended before treating a missing check-in as a missed day.

Provide a way to correct accidental check-ins where appropriate.

Use server-side validation to prevent duplicate check-ins caused by multiple taps, retries, or simultaneous updates on different devices.


### 10.3 RESETTING A STREAK

Users should be able to manually reset a streak.

When resetting, display a confirmation dialog using supportive language.

Example:

"Start again"

"Your previous progress still matters. Reset your current streak and begin a new one."

The user may optionally provide:

- A short reflection.
- What triggered the setback.
- Lessons learned.
- What they want to do differently next time.

These notes must be optional and private.

Resetting a streak must NOT:

- Delete its previous history.
- Remove its personal best.
- Erase completed days.
- Delete previously achieved milestones.
- Reset unrelated habits or streaks.

Store each reset as a historical event.

A reset should begin a new current streak while retaining the previous successful periods.

If a reset is logged today, mark that day as containing a reset in the historical analytics.

Handle multiple resets on the same day without creating duplicate daily outcomes.

Avoid punitive language such as "You failed."


### 10.4 STREAK MILESTONES

Provide sensible predefined milestones, such as:

- 1 day.
- 3 days.
- 7 days.
- 14 days.
- 21 days.
- 30 days.
- 45 days.
- 60 days.
- 90 days.
- 180 days.
- 365 days.

Display:

- Current streak.
- Personal best.
- Next milestone.
- Progress toward next milestone.

Eventually allow custom milestones.

A streak reset should not remove an achievement that the user previously earned.


### 10.5 ADDITIONAL STREAK METRICS

Do not make the current streak the only indicator of success.

Also track:

- Number of successful days.
- Number of reset days.
- Number of manual check-in days.
- Number of missed check-ins.
- Overall successful-day percentage.
- Longest successful period.
- Recent consistency over selectable time ranges.

Distinguish these states:

- Confirmed success.
- Automatically presumed success.
- Pending check-in.
- Missed check-in.
- Logged reset.
- Untracked day.

A missed check-in is not necessarily evidence that the user engaged in the behavior.

Do not conflate missing data with a confirmed relapse.

The idea is to recognize long-term improvement even when an individual streak breaks.


## 11. PROGRESS SECTION

The Progress section combines historical information from the Habits and Quit sections.

The user should be able to view:

- Overall habit consistency.
- Overall quit consistency.
- Combined progress.
- Individual habit statistics.
- Individual streak statistics.
- Recent improvements.

Support selectable time ranges:

- Last 7 days.
- Last 14 days.
- Last 30 days.
- Current month.
- Last 90 days.
- Current year.
- All time.

Implement the shortest and most frequently used ranges first.


### 11.1 HISTORICAL HABIT CONSISTENCY

Historical analytics must preserve incremental progress.

For a given habit:

habit_consistency =
    sum of daily completion fractions
    / number of scheduled days

For example:

Monday: 80%
Tuesday: 100%
Wednesday: 90%

Consistency = (0.8 + 1.0 + 0.9) / 3
            = 90%

Do not report this as 33% consistency simply because the user only fully completed the habit on one of three days.

Only include days when the habit was scheduled and existed.

Do not count dates before the habit was created.

Do not count dates after the habit was archived.

Preserve the target that was applicable to each historical day.

Changing a reading target from ten pages to twenty pages must not retroactively alter the completion percentage from previous days.


### 11.2 DAILY BAR CHART

Implement a clean, responsive bar chart.

Each day should show two comparable metrics:

- Good habit completion percentage.
- Quit streak success percentage.

Use separate colors for each metric.

Suggested colors:

- Green for good habits.
- Purple or blue for quit streaks.

Use two adjacent bars per day rather than incorrectly stacking two independent percentages on top of one another.

The chart should:

- Update when new progress is recorded.
- Support filtering by individual habit or streak.
- Support selectable date ranges.
- Allow the user to inspect exact percentages.
- Allow clicking or tapping on a specific day for detailed information.

Make the chart readable on mobile.


### 11.3 MONTHLY ACTIVITY RINGS

This is another important feature.

Create a monthly calendar view inspired by the concept of activity rings.

Each day of the month should display its date number surrounded by two concentric progress rings.

Outer ring:

- Good habit completion percentage.
- Green by default.

Inner ring:

- Percentage of unwanted behaviors successfully avoided.
- Purple or blue by default.

For example:

December 19

Outer ring: 80% filled
Inner ring: 100% filled

This means the user completed 80% of their positive habit targets and remained on track with 100% of their tracked unwanted behaviors.

The calendar should support:

- Previous and next month navigation.
- Current-day highlighting.
- Clicking or tapping any historical day.
- A legend explaining both rings.
- Individual habit and streak filters.

When selecting a day, show a detailed breakdown:

- Every scheduled good habit.
- The amount completed for counter habits.
- Completed and incomplete checkbox habits.
- Manual streak check-ins.
- Automatic streak status.
- Any logged resets.
- Daily percentages.

Use a small additional indicator for logged resets if necessary, without creating a confusing or overly punitive interface.

Pending manual check-ins and automatic streaks still in progress today should be identifiable as provisional when appropriate.

Future days should appear empty.

Days before tracking began should be distinguishable from days with genuinely zero progress.


### 11.4 ANNUAL HEATMAP

In a later development phase, implement a GitHub-style contribution heatmap.

Each square represents one calendar day.

The color intensity represents the selected consistency metric.

Allow filtering between:

- Good habits.
- Quit streaks.
- Overall consistency.
- Individual habits.
- Individual streaks.

Clicking a square should display details for that day.

The heatmap should help the user visualize long-term consistency.


### 11.5 COMBINED SCORE

Keep good habit progress and quit progress separate by default.

A combined score may be useful for high-level analytics.

Suggested initial formula:

combined_score =
    (habit_completion_score + quit_success_score) / 2

Only calculate this when both scores exist.

If a user only tracks one category, show that category's available score.

Do not silently interpret absent categories as zero.

Document this calculation clearly.

Allow future experimentation with other scoring models, but do not complicate the first version.


## 12. USER ACCOUNTS AND AUTHENTICATION

The application must support multiple independent users.

Each user must have their own:

- Habits.
- Habit progress records.
- Streaks.
- Streak events.
- Historical analytics.
- Preferences.
- Theme.
- Entitlement and payment status.
- Bug reports.

All user data must be securely isolated.


### 12.1 SIGN-UP OPTIONS

Provide:

- Continue with Google.
- Sign up with email and password.

Email/password registration should require email verification.

Use a trusted, managed authentication provider.

Do not build password hashing, session issuance, OAuth, recovery,
or authentication infrastructure from scratch.


### 12.2 LOGIN OPTIONS

Provide:

- Google sign-in.
- Email and password sign-in.

Preferred email/password login experience:

1. User enters their email address.
2. User enters their password.
3. The authentication provider verifies the password.
4. An email verification code is sent to their verified email address.
5. The user enters that code.
6. The user gains access to the authenticated application.

The desired experience is an email-based two-step login flow.

However, do not incorrectly assume all managed authentication
providers support email codes as a true second authentication factor.

Conduct an authentication proof of concept before selecting the final
provider.

Evaluate:

- Whether password followed by email OTP is supported.
- Whether the challenge can be enforced on every fresh login.
- Google OAuth support.
- Forgot-password support.
- Account recovery when an email factor is enabled.
- Secure account linking.
- Web and Expo/React Native SDK support.
- Session management and revocation.
- Rate limiting and brute-force protection.
- Production pricing and free-tier constraints.
- Compatibility with Supabase/PostgreSQL.

Possible provider to evaluate first:

Descope, using managed authentication flows to implement the
password, email verification, and Google OAuth experience.

Other options to evaluate:

- Clerk.
- Supabase Auth.
- Amazon Cognito.
- Auth0.

Be aware that:

- Supabase Auth's built-in MFA may not provide email OTP as
  a second factor.
- Clerk Device Trust can provide email-based new-device verification,
  which is not the same as requiring an email code on every login.
- Some providers require a separate recovery channel when
  email OTP is used as a second factor.

Verify these limitations against the latest official documentation.

If the exact requested email-code flow is not securely supported,
do not implement a superficial client-side alternative.

Instead, explain the tradeoff and ask the project owner to choose
between supported options.

An authenticator-app-based second factor or passkeys may also
be offered later for users who want stronger protection.


### 12.3 FORGOT PASSWORD

Include a clear "Forgot password?" option.

The recovery process should:

- Be managed by the authentication provider.
- Send a secure reset link or verification code.
- Allow the user to set a new password.
- Handle expired reset links.
- Prevent unauthorized access.
- Revoke other sessions when appropriate.
- Avoid leaking whether a specific email address has an account.

Do not store passwords, plaintext verification codes, recovery tokens,
or sensitive session information in the application's database.


### 12.4 ACCOUNT LINKING

Users may initially register using Google and later want to use a
password, or vice versa.

Handle account linking securely through the authentication provider.

Do not merge two accounts simply because they contain matching email
address strings.

Require verified identity and provider-supported linking.

Prevent accidental creation of multiple isolated accounts for the
same user where secure linking is appropriate.


### 12.5 ACCOUNT MANAGEMENT

Provide:

- Sign out.
- Change display name.
- Change password where applicable.
- Manage connected sign-in methods.
- Manage authentication preferences.
- Manage active sessions where supported.
- Export personal data.
- Delete account with confirmation and reauthentication.

Deleting an account should remove associated private data according
to a clearly documented retention and deletion policy.


## 13. PRIVACY AND DATA SECURITY

Some users may track very personal or sensitive behaviors.

Privacy is not an optional premium feature.

All users must receive the same core security protections.

Requirements:

- All individual tracking data is private by default.
- No public profile or public streak URLs in the initial release.
- No ability to access another user's habits or progress.
- Authenticated access to all private application routes.
- Server-side authorization for every private data operation.
- Row-level security for user-owned database tables.
- HTTPS in production.
- Secure session and cookie configuration.
- CSRF protection where applicable.
- Validated and sanitized user inputs.
- Restrict OAuth redirects to authorized URLs.
- Never expose privileged database credentials to the frontend.
- Never trust a user ID supplied by the client as proof of ownership.
- Use server-verified authenticated identity.
- Rate-limit sensitive endpoints.
- Avoid including habit names and streak notes in application logs.

Keep raw habit names, streak names, and private reflections out of:

- Advertising analytics.
- General product analytics.
- Error-monitoring payloads.
- Session replay tools.
- Public URLs.
- Third-party tracking systems.

Do not use private user activity for targeted advertising.

A user should not have to worry that tracking a sensitive behavior
will result in ads related to that behavior.

If administrator access is required for support purposes, make it
restricted, auditable, and explicitly justified. Admins should not
automatically have an interface for browsing people's private habits.

Implement automated tests using two different user accounts to verify
that neither account can read, modify, or delete the other's data.

Do not deploy the public multi-user application until user isolation
has been tested successfully.


## 14. NEW USER ONBOARDING

When a user creates an account, do not present a completely blank
and confusing dashboard.

Create a simple onboarding flow.

Example:

"Welcome to habiting."

"Start with a few small habits. You can always change them later."

Provide pre-filled, editable starter habits such as:

- Drink three bottles of water.
- Read ten pages.
- Journal.
- Make your bed.
- Meditate.

Provide a few optional starter quit streaks, such as:

- Avoid mindless scrolling.
- Avoid unnecessary phone use.
- Avoid unplanned gaming.

Avoid pre-populating sensitive addiction categories or implying that
the user has a particular addiction.

The user should be able to:

- Accept starter habits.
- Customize them.
- Remove them.
- Skip onboarding.
- Start from scratch.

Starter habits and streaks should begin at zero.

Do not fabricate historical progress or claim that a new user already
has a thirty-day streak.

Make starter-data seeding idempotent so that refreshing the application,
logging in from a second device, or retrying onboarding does not create
duplicate habits.

Keep onboarding short.

The user should be able to start tracking progress quickly.


## 15. PROFILE AND SETTINGS

Include a Profile tab containing:

### General

- Display name.
- Account information.
- Time zone.
- Region or date-format preferences if useful.

### Appearance

- Light mode.
- Dark mode.
- System default.

### Feedback preferences

- Confetti toggle.
- Sound effects toggle.
- Haptic feedback toggle.
- Achievement notifications.

### Notifications

Implement after the core tracking experience is stable:

- Optional daily habit reminders.
- Optional manual streak check-in reminders.
- Configurable reminder times.
- Quiet hours.
- Easy notification disabling.

### Data

- Export personal tracking data.
- Manage archived habits.
- Account deletion.

### Support

- Report a bug.
- Request a feature.
- Provide general feedback.
- View application version.
- View release notes.

### Monetization, in later phases

- Current plan.
- Trial status.
- Lifetime Premium upgrade.
- Payment and purchase information.
- Restore purchases on applicable platforms.


## 16. APPEARANCE AND THEMES

The application should have a very simple, modern interface.

Prioritize usability over decorative complexity.

Design direction:

- Clean typography.
- Adequate whitespace.
- Minimal borders and shadows.
- Consistent spacing.
- Simple progress indicators.
- Rounded components where appropriate.
- Accessible contrast.
- Thoughtful empty states.
- No cluttered dashboards.
- No unnecessary explanatory text.

Use the existing mockup's green and purple visual distinction as a
starting point.

Green represents building positive habits.

Purple represents avoiding unwanted behaviors.

Support:

1. Light theme.
2. Dark theme.
3. Automatically follow the system theme.

Store the user's selected appearance preference and synchronize it
across devices.

Build the theme system using semantic design tokens or CSS variables.

Example tokens:

- background
- surface
- surface-muted
- foreground
- foreground-muted
- border
- primary
- primary-hover
- habit-progress
- quit-progress
- success
- warning
- danger

Do not hardcode presentation colors throughout individual components.

This should make future themes easier to implement.

Potential future themes:

- Minimal monochrome.
- Midnight.
- Forest.
- Ocean.
- Custom accent colors.

Only implement light, dark, and system themes initially.

Ensure all charts, activity rings, modals, form controls, navigation
elements, and feedback animations work in both light and dark mode.

Avoid unwanted theme flashing during page loading.

Test keyboard navigation, screen-reader labeling, reduced motion,
and touch accessibility.


## 17. BUG REPORTING AND USER FEEDBACK

Implement a built-in bug reporting and feedback feature.

This is especially important because I want to have friends test
early versions of the application.

The feature should be easily accessible from the Profile tab.

Allow users to select a feedback type:

- Bug report.
- Feature request.
- General feedback.

A bug report should support:

- Short title.
- Detailed description.
- Steps to reproduce.
- Expected behavior.
- Actual behavior.
- Optional severity.
- Optional screenshot attachment.
- Optional permission to contact the reporter.

With the user's consent, include helpful non-sensitive diagnostic data:

- Application version.
- Device type.
- Browser.
- Operating system.
- Screen or route.
- Timestamp.
- Sanitized error identifier.

Do not automatically include:

- Private habit names.
- Streak information.
- Relapse notes.
- Passwords.
- Authentication tokens.
- Full session recordings.
- Unredacted sensitive information.

Make screenshot uploads optional and warn users not to include
sensitive information.

Store reports in a private database or secure issue workflow.

Return a report confirmation and a reference ID.

Initially, I should be able to review reports through a restricted
admin interface or private database dashboard.

Eventually, allow integration with GitHub Issues or a dedicated
feedback-management system.

If using GitHub Issues, never post sensitive user information into
a public repository.

Potential future feedback features:

- Report status.
- Feature voting.
- In-app changelog.
- User feedback surveys.
- Beta tester invitations.

Keep the first implementation simple.


## 18. MONETIZATION STRATEGY — FUTURE PHASE

Do not prioritize monetization before product validation.

I do not want subscriptions.

The long-term business model should potentially combine a free
version with a one-time Premium purchase.


### 18.1 FREE VERSION

The free version should provide meaningful functionality.

During alpha and beta testing, avoid restrictive paywalls.

Eventually, potential free-tier limitations could include:

- A reasonable number of active habits.
- A reasonable number of active quit streaks.
- Basic progress analytics.
- Standard themes.
- Limited advanced customization.

Do not determine final free-tier limits without discussing them
with me and collecting feedback from testers.

Privacy, security, basic habit tracking, account recovery, and data
export must remain available to free users.


### 18.2 LIFETIME PREMIUM

The intended starting price is approximately:

$9.99 USD as a one-time payment.

This is not a recurring subscription.

Premium may provide:

- Unlimited habits.
- Unlimited quit streaks.
- Ad-free experience.
- Advanced analytics.
- Additional themes.
- Enhanced customization.
- Other future premium features.

Premium access should be stored as an account-level entitlement.

Once a user purchases Premium, they should be able to access it
when signing in on supported devices.

Market this as lifetime access to eligible features for the
lifetime of the service. Do not promise perpetual operation or
undefined future third-party services.

Because a one-time purchase creates ongoing hosting costs, monitor
the sustainability of this pricing model before committing to it publicly.


### 18.3 SEVEN-DAY FREE TRIAL

Eventually offer a seven-day Premium trial.

Suggested initial trial design:

- No payment card required.
- No automatic billing.
- No automatic subscription.
- One trial per eligible account.
- Clear trial start and end dates.
- Optional reminder before expiration.
- Users can explicitly purchase Lifetime Premium after the trial.

Trial expiration should never delete a user's data.

If free users have more trackers than the eventual free-tier limit,
preserve existing records. A reasonable policy is to restrict
creating additional trackers rather than destroying existing ones.

Do not pressure users into purchasing using misleading countdowns
or artificial urgency.


### 18.4 PAYMENT PROCESSING

For the web version, use Stripe Checkout for a one-time payment.

Do not build custom payment-card handling.

Payment implementation requirements:

- Server-side checkout-session creation.
- Server-controlled pricing.
- Verified Stripe webhook signatures.
- Idempotent webhook processing.
- Confirm successful payment before granting Premium.
- Do not grant access based solely on a browser success redirect.
- Handle refunds and disputes.
- Prevent duplicate charges.
- Maintain a payment and entitlement history.
- Use test mode before enabling real transactions.

Do not store complete payment-card information.

Review current App Store and Google Play payment policies before
implementing digital purchases in the native mobile applications.

Do not assume that web payment flows can automatically be reused
inside native apps without additional requirements.


### 18.5 ADVERTISING

Advertising is a future consideration, not an MVP feature.

Potentially introduce tasteful advertising after the application
has a sufficiently stable user base.

Advertising must not interfere with tracking habits.

Avoid:

- Full-screen interstitial ads after habit completions.
- Ads inside quit-streak reset flows.
- Ads that interrupt streak check-ins.
- Ads that make the application difficult to use.
- Personalized advertising based on private tracking activity.

Prefer contextual advertising on public informational pages
initially, rather than exposing private dashboards to ad networks.

Evaluate the privacy, consent, security, and policy implications
before enabling any third-party advertising scripts.

Premium users should receive an ad-free experience.

Do not add live advertising integrations during the alpha or beta
development stages.


## 19. RECOMMENDED TECHNICAL STACK

Use the following stack as the initial engineering direction.

Verify current official documentation and compatible package versions
before implementation.

### Web frontend

- Next.js using the App Router.
- React.
- TypeScript with strict mode.
- Tailwind CSS.
- shadcn/ui or similarly accessible component primitives.
- Lucide icons.

Use the current stable and mutually compatible versions of these
technologies rather than arbitrarily installing experimental releases.

### Backend

Initially use:

- Next.js Route Handlers and/or server actions.
- Supabase-hosted PostgreSQL.
- A managed authentication provider.
- Server-side business logic for sensitive operations.

Avoid building a separate microservice architecture for the MVP.

A well-structured modular monolith is sufficient.

### Database

- PostgreSQL through Supabase.
- SQL migrations committed to version control.
- Row-level security.
- Appropriate indexes and constraints.
- Transactional data operations.

### Authentication

Evaluate Descope or another suitable managed provider as described
in the authentication section.

Use a first-class Supabase third-party authentication integration
or compatible OpenID Connect integration where appropriate.

Verify the authentication provider's token claims, authorization
behavior, and compatibility before implementing database policies.

Do not assume an external provider's subject identifier is always
a UUID or that auth.uid() will automatically work with it.

### Data fetching and synchronization

Consider:

- TanStack Query for client-side server-state management.
- Supabase Realtime for appropriate authenticated update channels.
- Optimistic updates for responsive habit interactions.
- Background refetching when an application returns to focus.

Do not unnecessarily introduce multiple global state-management
libraries.

### Forms and validation

- React Hook Form where useful.
- Zod for shared runtime validation.

Validate all write operations server-side even if the frontend
already validated the input.

### Charts

- Recharts or another suitable React charting library.
- Lightweight custom calendar ring components.
- CSS-based or component-based annual heatmap.

Avoid heavy visualization frameworks unless necessary.

### Animations

- CSS transitions for simple interactions.
- Motion or equivalent for meaningful animations.
- canvas-confetti or equivalent lightweight celebration effects.

Respect accessibility and motion preferences.

### Future mobile applications

- React Native.
- Expo.
- Expo Router.
- Secure platform-specific credential storage.

Share domain logic, validation schemas, TypeScript types, and API
contracts across web and native applications.

Do not attempt to force all web UI components to be reused directly
in the native application.

### Deployment

- Vercel for the Next.js web application.
- Supabase for PostgreSQL and appropriate backend services.
- Managed authentication provider.
- GitHub for source control.
- GitHub Actions for continuous integration as needed.

### Email

Use the managed authentication provider's verified email delivery
for authentication emails.

For future transactional or reminder emails, consider a provider
such as Resend.

Configure domain verification and email deliverability correctly.

Do not implement an independent password-reset email system outside
the chosen managed authentication solution.

### Monitoring

Consider:

- Sentry for sanitized application error monitoring.
- Privacy-conscious product analytics.
- Server logs with sensitive information removed.

Do not enable session replay by default.

### Payments

- Stripe Checkout.
- Stripe webhooks.

Only add payment dependencies when beginning the monetization phase.


## 20. PROJECT ARCHITECTURE

Keep the repository organized and maintainable.

Initially, a single Next.js application is acceptable.

Structure it so it can evolve into a monorepo when a separate native
mobile application is introduced.

Suggested future monorepo structure:

habiting/
  apps/
    web/
    mobile/
  packages/
    core/
    types/
    validation/
    api-client/
    design-tokens/
  supabase/
    migrations/
    seed/
    tests/
  docs/
    architecture.md
    requirements.md
    roadmap.md
    development.md
    testing.md
    security.md
  README.md

Do not create unnecessary packages or placeholder applications just
to satisfy this future directory structure during the MVP.

The core package can eventually contain:

- Habit progress formulas.
- Streak calculation logic.
- Date and time zone utilities.
- Historical analytics.
- Shared business rules.

These functions should be testable independently of the UI.

Keep business logic separate from React components.

Avoid duplicating scoring logic in multiple locations.


## 21. SUGGESTED DATABASE SCHEMA

This is a proposed starting model, not a finalized schema.

Review and refine it before creating migrations.

### profiles

- id
- auth_provider
- auth_subject
- display_name
- timezone
- theme
- onboarding_completed
- created_at
- updated_at

Use a stable application user ID and securely map it to the
authentication-provider identity.

### user_preferences

- user_id
- confetti_enabled
- sound_enabled
- haptic_feedback_enabled
- notification_preferences
- created_at
- updated_at

### habits

- id
- user_id
- name
- description
- icon
- color
- tracking_type
- daily_target
- unit
- sort_order
- created_at
- effective_start_date
- archived_at
- effective_end_date
- updated_at

### habit_progress

- id
- user_id
- habit_id
- local_date
- progress_count
- target_snapshot
- created_at
- updated_at
- version

Enforce a unique constraint on habit_id and local_date.

Use target_snapshot to preserve the goal applicable to historical
progress.

Consider a separate habit_settings_history table or similarly simple
versioned configuration model to preserve the correct target and
schedule on dates without explicit progress entries.

### quit_streaks

- id
- user_id
- name
- description
- icon
- tracking_mode
- start_date
- start_timestamp
- created_at
- archived_at
- updated_at

### streak_events

- id
- user_id
- streak_id
- event_type
- local_date
- event_timestamp
- optional_note
- created_at

Potential event types:

- started
- manual_check_in
- check_in_corrected
- reset
- tracking_mode_changed
- archived
- restored

Use events and/or dated mode configuration history to preserve the
historical meaning of streak activity.

Changing a streak from manual mode to automatic mode must not
retroactively reinterpret all prior days as automatic successes.

### achievements

- id
- user_id
- achievement_type
- related_habit_id
- related_streak_id
- achieved_at

### feedback_reports

- id
- user_id
- report_type
- title
- description
- steps_to_reproduce
- expected_behavior
- actual_behavior
- sanitized_diagnostics
- attachment_reference
- status
- created_at
- updated_at

### Future monetization tables

entitlements:

- id
- user_id
- entitlement_type
- status
- source
- granted_at
- revoked_at

trials:

- id
- user_id
- started_at
- expires_at

purchases:

- id
- user_id
- payment_provider
- provider_transaction_id
- amount
- currency
- payment_status
- purchased_at

Create future monetization tables when the applicable phase begins.

Do not prematurely implement every possible table.

### Database requirements

- Use appropriate foreign keys.
- Enforce ownership relationships.
- Add useful indexes.
- Use constraints to prevent invalid values.
- Ensure progress counts stay within the target.
- Handle duplicate requests safely.
- Enforce one manual check-in per streak per eligible date.
- Implement row-level security policies for private records.
- Ensure derived statistics cannot leak another user's data.
- Keep migrations reproducible and version-controlled.

Avoid storing computed statistics as independent sources of truth
unless performance later requires materialized aggregates.

Initially, derive scores and streak statistics from authoritative
progress records and events.


## 22. CROSS-DEVICE SYNCHRONIZATION

The backend must become the source of truth.

Example:

I sign in on my iPhone and increment my water habit.

I should be able to open the desktop website and see the updated
water count and daily score.

Handle:

- Updates from another browser tab.
- Updates from different devices.
- Concurrent increment requests.
- Duplicate requests.
- Network failures.
- Expired sessions.
- Stale cached data.

For counters, prefer atomic increment/decrement operations over
blindly writing a stale client-side count.

An example problem:

My desktop and phone both show one bottle.

I increment the desktop to two bottles.
At the same time, I increment the phone.

The resulting server state should correctly reflect three bottles,
subject to the daily target.

Do not let one device accidentally overwrite the other's increment.

Optimistic UI updates should feel immediate, but handle failed
requests by rolling back or reconciling with the confirmed server state.

Use idempotency mechanisms for retried writes where appropriate.

Offline editing is a later-phase enhancement.

Do not advertise offline synchronization until it is implemented
and tested.


## 23. TESTING REQUIREMENTS

Treat tests as a core part of development.

Recommended tools:

- Vitest for unit tests.
- React Testing Library where appropriate.
- Playwright for web end-to-end testing.
- Database tests for ownership and row-level security.
- Appropriate native testing tools when mobile development begins.

Always write tests for the important business logic.

### Habit calculation tests

Test:

- No active habits.
- One checkbox habit.
- Multiple checkbox habits.
- Counter habits.
- Partial completion.
- A mix of counter and checkbox habits.
- Incrementing by one.
- Decrementing by one.
- Maximum target enforcement.
- Minimum zero enforcement.
- All habits completed.
- Rounding precision.
- Historical target changes.
- Archived habits.
- New habits created mid-month.

Explicitly test the four-habit example in the incremental progress
algorithm section.

### Streak tests

Test:

- Automatic streak creation.
- Manual streak creation.
- First check-in.
- Duplicate check-in.
- Missing a full day.
- Pending check-in today.
- Resetting a streak.
- Preserving the longest streak.
- Multiple resets.
- Tracking mode changes.
- Milestone crossing.
- Leap years.
- Daylight saving time.

### Time zone tests

Test:

- Midnight rollover.
- Opening the application after midnight.
- Different user time zones.
- Time zone changes.
- Daylight saving transitions.
- Historical local-date preservation.

### Authentication tests

Test:

- Email registration.
- Email verification.
- Password login.
- Required email-code challenge where supported.
- Invalid verification code.
- Expired verification code.
- Google login.
- Password recovery.
- Authenticated route protection.
- Signing out.
- Expired sessions.
- Account linking.
- Cross-account isolation.

### Synchronization tests

Test:

- Updates between two browser sessions.
- Simultaneous counter increments.
- Failed optimistic updates.
- Duplicate network requests.
- Reconnection after interruption.

### UI tests

Test:

- Light mode.
- Dark mode.
- Mobile layout.
- Desktop layout.
- Keyboard navigation.
- Reduced-motion settings.
- Screen-reader labels.
- Empty states.
- Loading states.
- Error states.

### Payment tests — future phase

Test:

- Successful one-time purchase.
- Cancelled checkout.
- Failed payment.
- Duplicate webhook.
- Refund.
- Trial expiration.
- Premium entitlement enforcement.
- Premium access across supported devices.

Never use real payment transactions for development testing.


## 24. DEVELOPMENT ROADMAP

Build this project in small, independently testable phases.

Do not advance simply because a feature has been coded.

Each phase should have:

- A clear scope.
- A working implementation.
- Automated tests where applicable.
- A preview deployment.
- A manual testing checklist.
- Known limitations.
- Feedback from testers when applicable.
- Explicit approval before advancing.

Do not overengineer future features that have not been validated.


### PHASE 0 — PLANNING AND PROJECT FOUNDATION

Goal:

Make the project easy to develop and maintain.

Tasks:

- Inspect the reference repository and interactive mockup.
- Establish the architecture.
- Create a new GitHub repository.
- Initialize the Next.js project.
- Configure TypeScript.
- Configure formatting and linting.
- Establish initial design tokens.
- Set up environment variable handling.
- Set up testing tools.
- Create development documentation.
- Draft the initial database architecture.
- Evaluate authentication providers.
- Perform a small authentication proof of concept.
- Establish local, staging, and production environment strategy.

Do not create paid services or incur charges without my approval.

Deliverables:

- Initial repository.
- Working development environment.
- Documented architecture.
- Prioritized implementation backlog.
- Recommended authentication provider with explained tradeoffs.

Exit criteria:

- Project runs locally.
- Baseline tests pass.
- The authentication strategy is viable.
- The project owner has reviewed the proposed stack.


### PHASE 1 — INTERACTIVE HABIT TRACKING

Goal:

Build a small but satisfying positive habit tracker.

Tasks:

- Create the basic application layout.
- Implement the four-tab navigation.
- Build the Habits dashboard.
- Implement checkbox habits.
- Implement counter habits.
- Implement creating and editing habits.
- Implement archiving habits.
- Implement incremental daily scoring.
- Implement progress bars.
- Implement completion animations.
- Implement light, dark, and system themes.
- Implement initial responsive mobile and desktop layouts.

Temporary persistence is acceptable in a purely local development
prototype, provided it is clearly marked as such.

Users should not mistake local prototype data for cloud-synced data.

Testing focus:

- Does the application feel satisfying?
- Does every small increment visibly increase the overall score?
- Is logging an action fast?
- Is the interface clean and intuitive?

Exit criteria:

- Habit goal changes calculate correctly.
- Counter controls work reliably.
- Mobile and desktop layouts are usable.
- Progress animations are not distracting.
- The owner approves the core habit experience.


### PHASE 2 — MULTI-USER AUTHENTICATION AND CLOUD PERSISTENCE

Goal:

Turn the local prototype into a real, private multi-user application.

Tasks:

- Integrate the selected managed authentication provider.
- Implement Google sign-in.
- Implement email and password registration.
- Implement verified-email flow.
- Implement the agreed two-step login experience.
- Implement forgotten-password recovery.
- Implement authenticated route protection.
- Set up Supabase/PostgreSQL.
- Implement database migrations.
- Implement row-level security.
- Connect habits and progress to the backend.
- Implement per-user data isolation.
- Implement configured time zones and daily rollover.
- Implement starter-habit onboarding.
- Implement persisted user preferences.
- Implement basic cross-device synchronization.
- Add a built-in bug reporting form.

Deployment:

Create a private or invite-only alpha environment.

Invite approximately three to five consenting friends to test.

Keep monetization disabled.

Exit criteria:

- Users can register and log in.
- Each user's data is private.
- Correct partial progress is preserved after reloading.
- The daily checklist resets correctly.
- Data syncs across devices.
- New users receive editable starter habits.
- Bug reports can be submitted.
- Cross-account authorization tests pass.


### PHASE 3 — QUIT AND STREAK TRACKING

Goal:

Introduce the second major product feature.

Tasks:

- Implement the Quit dashboard.
- Implement streak creation and editing.
- Implement automatic tracking mode.
- Implement manual daily check-in mode.
- Implement current streak calculations.
- Implement longest streak calculations.
- Implement milestones.
- Implement streak resets.
- Implement optional private reflections.
- Implement reset history.
- Implement starter quit-streak suggestions.

Testing focus:

- Can users understand the two tracking modes?
- Does a manual streak handle a missed day correctly?
- Does an automatic streak increase as expected?
- Does resetting feel supportive rather than punitive?
- Is historical progress preserved?

Exit criteria:

- Both tracking modes work reliably.
- Resets preserve historical data and records.
- Duplicate check-ins are prevented.
- Streak calculations pass unit tests.
- Alpha testers understand the feature without instructions.


### PHASE 4 — PROGRESS ANALYTICS

Goal:

Make long-term improvement clearly visible.

Tasks:

- Implement habit consistency metrics.
- Implement quit consistency metrics.
- Implement daily bar charts.
- Implement time-range selection.
- Implement monthly activity rings.
- Implement detailed historical day views.
- Implement individual habit and streak filters.
- Handle incomplete, missing, and provisional data correctly.
- Add historical consistency summaries.

Introduce features gradually.

First release:

- Seven-day and thirty-day charts.
- Monthly activity rings.
- Daily breakdown.
- Individual habit consistency.

Second release:

- Additional date ranges.
- Annual heatmap.
- More detailed comparisons.
- Personal improvement metrics.

Testing focus:

- Are users able to understand their historical progress?
- Are partial achievements accurately reflected?
- Can users distinguish good habits from quit streaks?
- Does the visualization motivate rather than overwhelm?

Exit criteria:

- Analytics agree with authoritative tracking data.
- Charts accurately reflect partial completion.
- Calendar rings are readable on mobile.
- Selecting any historical day shows correct details.


### PHASE 5 — CLOSED BETA AND QUALITY IMPROVEMENTS

Goal:

Allow a larger group of friends to use the application regularly.

Potentially invite ten to twenty testers.

Tasks:

- Fix reported bugs.
- Improve loading and error states.
- Refine onboarding.
- Improve accessibility.
- Improve responsiveness.
- Improve synchronization reliability.
- Add account-data export.
- Add account deletion.
- Add basic error monitoring with privacy protections.
- Introduce optional reminders.
- Improve performance.
- Add a small release-notes page.
- Create a private feedback review workflow.

Ask testers questions such as:

- Did you understand the application without an explanation?
- Were you able to create the habits you wanted?
- Did incremental progress feel satisfying?
- Did you return to the application throughout the day?
- Did you experience synchronization issues?
- Were the streak tracking modes understandable?
- Were the analytics helpful?
- What feature felt unnecessary?
- What single improvement would make you use the app more?

Prioritize genuine pain points over adding more features.

Exit criteria:

- No unresolved critical privacy or security issues.
- Reliable core tracking and authentication.
- No critical data-loss bugs.
- Testers can use the app independently.
- The owner approves moving toward a public release.


### PHASE 6 — PWA AND MOBILE EXPERIENCE

Goal:

Make the mobile web experience feel close to an installed app.

Tasks:

- Add PWA manifest and icons.
- Implement installability where supported.
- Improve standalone display.
- Refine safe-area handling.
- Improve touch interactions.
- Introduce carefully designed offline support.
- Implement queued updates and conflict reconciliation.
- Add optional push reminders where supported.

Exit criteria:

- Mobile installation works on supported platforms.
- Core tracking works reliably on mobile web.
- Offline behavior is explicitly tested.
- Private user data is not exposed through unsafe caching.


### PHASE 7 — PUBLIC WEB RELEASE

Goal:

Make the validated web application available publicly.

Tasks:

- Acquire and configure a production domain if approved.
- Configure production authentication.
- Verify email deliverability.
- Publish appropriate privacy and terms documents.
- Complete security and accessibility reviews.
- Configure production monitoring.
- Establish backup and recovery procedures.
- Create a simple landing page.
- Establish a customer-support channel.
- Unrestrict registration when approved.
- Document known limitations.

Do not imply that this application is a replacement for professional
addiction treatment or medical care.

The core application is a personal tracking and self-improvement tool.

Exit criteria:

- Public release is explicitly approved.
- Production infrastructure is configured.
- User privacy and account isolation are verified.
- Core functionality is stable.


### PHASE 8 — NATIVE MOBILE APPS

Goal:

Bring the proven product to iOS and Android.

Tasks:

- Set up React Native and Expo.
- Extract reusable domain logic into shared packages.
- Implement native authentication.
- Build native versions of the four primary tabs.
- Implement shared backend access.
- Implement native haptics.
- Implement mobile-specific notifications.
- Implement appropriate secure credential storage.
- Test cross-device synchronization.
- Distribute early versions through TestFlight and Android
  internal/closed testing or equivalent supported channels.

Only pursue public app-store releases once the native apps are stable.

Review platform-specific authentication, privacy, distribution, and
payment requirements.

Exit criteria:

- Web and native clients use the same user accounts.
- Data synchronizes correctly.
- Native apps provide a good mobile experience.
- Native beta testers approve the core functionality.


### PHASE 9 — MONETIZATION

Goal:

Create a sustainable way to fund the application without subscriptions.

Tasks:

- Analyze actual infrastructure costs.
- Define the free and Lifetime Premium feature boundaries.
- Implement entitlement management.
- Implement the seven-day trial.
- Implement one-time Stripe payments on the web.
- Implement purchase restoration where applicable.
- Test webhook and refund behavior.
- Evaluate advertising providers and privacy implications.
- Introduce advertising only where appropriate.

Do not enable live billing or advertising without my approval.

Exit criteria:

- One-time payment functionality has been thoroughly tested.
- No recurring subscription is created.
- Trial expiration does not charge users automatically.
- Free users retain access to their existing data.
- Premium entitlements work across supported devices.
- The monetization approach respects privacy and usability.


### PHASE 10 — CONTINUOUS IMPROVEMENT

Potential future features:

- Custom habit schedules.
- Custom habit weights.
- Additional themes.
- Custom streak milestones.
- More analytics.
- Improved reminders.
- Home screen widgets.
- Optional Apple Health or Google Health Connect integrations,
  subject to explicit consent.
- Secure data imports.
- Notion-compatible widgets.
- Additional localization.
- Enhanced accessibility settings.
- Data visualization customization.

Do not treat this list as a commitment.

Prioritize future work based on actual user feedback.


## 25. DEVELOPMENT WORKFLOW

I want to develop this project progressively and understand what
is being built.

For every development phase:

1. Explain the intended scope.
2. Identify relevant technical decisions.
3. Break the work into small tasks.
4. Implement the smallest useful version first.
5. Write and run appropriate tests.
6. Check desktop and mobile layouts.
7. Verify light and dark themes.
8. Fix discovered issues.
9. Update the documentation.
10. Create a preview deployment when appropriate.
11. Provide a concise list of changes.
12. Provide a manual testing checklist.
13. Document known issues or limitations.
14. Recommend the next development phase.

Do not silently advance through the entire roadmap.

Wait for my feedback before implementing major additional phases.

Use Git responsibly:

- Commit small, meaningful changes.
- Use descriptive commit messages.
- Create feature branches when appropriate.
- Use pull requests for larger changes.
- Keep the main branch functional.
- Do not commit secrets.
- Do not commit production credentials.
- Do not overwrite unrelated work.
- Avoid destructive database migrations.

Prefer simple solutions that can be understood and maintained.

If an existing implementation can be improved without rewriting
everything, prefer the smaller improvement.


## 26. ENVIRONMENT AND DEPLOYMENT MANAGEMENT

Maintain separate configurations for:

- Local development.
- Staging/preview testing.
- Production.

Do not allow preview deployments to accidentally use production
payment credentials or expose production user data.

Use environment variables for:

- Database URLs.
- Database credentials.
- Authentication configuration.
- OAuth configuration.
- Email-provider credentials.
- Monitoring credentials.
- Stripe credentials when introduced.

Provide a documented .env.example file containing placeholder values.

Keep secret values out of:

- Git history.
- Client bundles.
- Test fixtures.
- Debug logs.
- Screenshots.
- Documentation shared publicly.

Implement reproducible database migrations.

Use test accounts and synthetic data for development.

Back up important production data and document a recovery process
before the public release.


## 27. DOCUMENTATION REQUIREMENTS

Maintain documentation throughout the project.

At minimum, create:

README.md

- Project overview.
- Tech stack.
- Local development instructions.
- Installation and setup.
- Environment variables.
- Available commands.
- Testing instructions.
- Deployment overview.

docs/requirements.md

- Product requirements.
- Feature definitions.
- Scoring rules.
- Streak behavior.
- Important UX decisions.

docs/architecture.md

- System architecture.
- Authentication strategy.
- Database relationships.
- Data synchronization.
- Important technical decisions.

docs/roadmap.md

- Development phases.
- Completed features.
- Planned features.
- Current priorities.
- Known blockers.

docs/testing.md

- Automated test commands.
- Manual testing checklists.
- Current testing limitations.

docs/security.md

- Authentication architecture.
- Ownership and authorization.
- Data privacy requirements.
- Sensitive-data handling.
- Security testing expectations.

Maintain these documents as the implementation evolves.

Do not let important product decisions exist only in chat history.


## 28. DEFINITION OF DONE

A feature is not done merely because it appears on the screen.

A feature should be considered complete when:

- It performs its intended function.
- It handles expected edge cases.
- Invalid inputs are handled appropriately.
- User-owned data is properly isolated.
- It behaves correctly on desktop and mobile.
- It works in light and dark themes.
- Loading and error states are present.
- Relevant tests pass.
- The implementation is maintainable.
- Documentation is updated.
- Known limitations are disclosed.

Avoid fake implementations.

Do not create buttons that appear functional but do nothing.

If a feature is not implemented, either omit it or clearly indicate
that it is not yet available.


## 29. YOUR FIRST TASK AS THE CODING AGENT

Do not immediately implement the entire application.

Begin with Phase 0.

First:

1. Review this complete product specification.
2. Inspect the reference GitHub repository and mockup if accessible.
3. Summarize your understanding of the product.
4. Identify any unclear requirements.
5. Propose the simplest viable architecture.
6. Evaluate authentication approaches against the requested
   Google, password, email-code, and recovery experience.
7. Explain expected infrastructure costs and free-tier limitations
   without purchasing anything.
8. Create a prioritized, granular implementation backlog.
9. Propose the initial database schema and security model.
10. Explain how you will test the incremental progress algorithm.
11. Suggest a practical Git branching and release workflow.
12. Identify the first small, independently testable deliverable.

Flag any technical assumptions, risks, or decisions that require
my input.

Once the planning work is complete, present the proposed plan
for my review.

Do not begin implementing later phases, adding monetization,
creating paid accounts, or launching a public release without
my approval.

Throughout this project, prioritize a small, polished, genuinely
functional product over a large collection of unfinished features.

The final goal is an application that helps people recognize and
celebrate the small steps they take toward becoming the person
they want to be.