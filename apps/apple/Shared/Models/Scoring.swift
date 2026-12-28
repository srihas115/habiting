import Foundation

// MARK: - Calendar Date Helpers (matches src/domain/dates.ts)

enum LocalDate {
    private static var utcCalendar: Calendar {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(secondsFromGMT: 0)!
        return cal
    }

    static func at(instant: Date = Date(), timeZoneIdentifier: String) -> String {
        let tz = TimeZone(identifier: timeZoneIdentifier) ?? .current
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = tz
        let comps = cal.dateComponents([.year, .month, .day], from: instant)
        return String(format: "%04d-%02d-%02d", comps.year ?? 1970, comps.month ?? 1, comps.day ?? 1)
    }

    static func parseUTCNoon(_ day: String) -> Date? {
        let parts = day.split(separator: "-")
        guard parts.count == 3,
              let y = Int(parts[0]),
              let m = Int(parts[1]),
              let d = Int(parts[2]) else { return nil }
        var comps = DateComponents()
        comps.year = y
        comps.month = m
        comps.day = d
        comps.hour = 12
        comps.minute = 0
        comps.second = 0
        return utcCalendar.date(from: comps)
    }

    static func formatUTC(_ date: Date) -> String {
        let comps = utcCalendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", comps.year ?? 1970, comps.month ?? 1, comps.day ?? 1)
    }

    static func shift(_ day: String, by delta: Int) -> String {
        guard let date = parseUTCNoon(day),
              let shifted = utcCalendar.date(byAdding: .day, value: delta, to: date) else {
            return day
        }
        return formatUTC(shifted)
    }

    static func next(_ day: String) -> String {
        shift(day, by: 1)
    }

    static func previous(_ day: String) -> String {
        shift(day, by: -1)
    }

    static func daysBetween(from: String, to: String) -> Int {
        guard let d1 = parseUTCNoon(from), let d2 = parseUTCNoon(to) else { return 0 }
        return utcCalendar.dateComponents([.day], from: d1, to: d2).day ?? 0
    }

    /// 0 = Sunday ... 6 = Saturday
    static func weekdayIndex(_ day: String) -> Int {
        guard let date = parseUTCNoon(day) else { return 0 }
        return max(0, min(6, utcCalendar.component(.weekday, from: date) - 1))
    }

    static func shortDateLabel(_ day: String) -> String {
        guard let date = parseUTCNoon(day) else { return day }
        let formatter = DateFormatter()
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "EEE, MMM d"
        return formatter.string(from: date)
    }

    static func displayLabel(_ day: String, today: String) -> String {
        if day == today { return "Today" }
        if day == shift(today, by: -1) { return "Yesterday" }
        return shortDateLabel(day)
    }

    static func monthTitle(year: Int, month: Int) -> String {
        var comps = DateComponents()
        comps.year = year
        comps.month = month
        comps.day = 1
        comps.hour = 12
        guard let date = utcCalendar.date(from: comps) else { return "\(year)-\(month)" }
        let formatter = DateFormatter()
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "MMMM yyyy"
        return formatter.string(from: date)
    }

    static func daysInMonth(year: Int, month: Int) -> [String] {
        var comps = DateComponents()
        comps.year = year
        comps.month = month
        comps.day = 1
        comps.hour = 12
        guard let firstDay = utcCalendar.date(from: comps),
              let range = utcCalendar.range(of: .day, in: .month, for: firstDay) else {
            return []
        }
        return range.map { day in
            String(format: "%04d-%02d-%02d", year, month, day)
        }
    }

    /// 1 = Sunday ... 7 = Saturday
    static func firstWeekdayOfMonth(year: Int, month: Int) -> Int {
        var comps = DateComponents()
        comps.year = year
        comps.month = month
        comps.day = 1
        comps.hour = 12
        guard let firstDay = utcCalendar.date(from: comps) else { return 1 }
        return utcCalendar.component(.weekday, from: firstDay)
    }

    static func formatDuration(_ seconds: Int) -> String {
        let clamped = max(0, seconds)
        let h = clamped / 3600
        let m = (clamped % 3600) / 60
        let s = clamped % 60
        if h > 0 {
            return String(format: "%d:%02d:%02d", h, m, s)
        }
        return String(format: "%02d:%02d", m, s)
    }
}

// MARK: - Interval Status (matches src/features/local-tracker/interval.ts)

struct IntervalStatus: Equatable, Sendable {
    let due: Bool
    let state: String // "due" | "upcoming" | "covered"
    let label: String
    let scheduleLabel: String
}

enum IntervalRules {
    private static let shortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

    static func describeSchedule(_ config: IntervalConfig) -> String {
        switch config.mode {
        case .every_days:
            return config.intervalDays == 1 ? "Every day" : "Every \(config.intervalDays) days"
        case .rolling:
            return config.intervalDays == 1 ? "Daily window" : "Rolling \(config.intervalDays)-day window"
        case .weekly:
            let sorted = Array(Set(config.daysOfWeek)).sorted()
            if sorted.count == 7 { return "Every day" }
            if sorted == [1, 2, 3, 4, 5] { return "Weekdays" }
            if sorted == [0, 6] { return "Weekends" }
            return sorted.compactMap { ($0 >= 0 && $0 <= 6) ? shortNames[$0] : nil }.joined(separator: ", ")
        }
    }

    static func statusOn(config: IntervalConfig, date: String, completedPriorDates: [String]) -> IntervalStatus {
        let scheduleLabel = describeSchedule(config)
        let intervalDays = max(1, config.intervalDays)
        switch config.mode {
        case .every_days:
            let diff = LocalDate.daysBetween(from: config.anchorDate, to: date)
            if diff < 0 {
                let wait = -diff
                return IntervalStatus(
                    due: false,
                    state: "upcoming",
                    label: wait == 1 ? "Due tomorrow" : "Starts \(LocalDate.shortDateLabel(config.anchorDate))",
                    scheduleLabel: scheduleLabel
                )
            }
            let rem = diff % intervalDays
            if rem == 0 {
                return IntervalStatus(due: true, state: "due", label: "Due today", scheduleLabel: scheduleLabel)
            }
            let wait = intervalDays - rem
            return IntervalStatus(
                due: false,
                state: "upcoming",
                label: wait == 1 ? "Due tomorrow" : "Due in \(wait) days",
                scheduleLabel: scheduleLabel
            )

        case .weekly:
            let allowed = Set(config.daysOfWeek)
            if allowed.contains(LocalDate.weekdayIndex(date)) {
                return IntervalStatus(due: true, state: "due", label: "Due today", scheduleLabel: scheduleLabel)
            }
            for offset in 1...7 {
                let candidate = LocalDate.shift(date, by: offset)
                let wd = LocalDate.weekdayIndex(candidate)
                if allowed.contains(wd) {
                    return IntervalStatus(
                        due: false,
                        state: "upcoming",
                        label: offset == 1 ? "Due tomorrow" : "Due \(shortNames[wd])",
                        scheduleLabel: scheduleLabel
                    )
                }
            }
            return IntervalStatus(due: false, state: "upcoming", label: "Scheduled", scheduleLabel: scheduleLabel)

        case .rolling:
            if let latest = completedPriorDates.filter({ $0 < date }).max() {
                let elapsed = LocalDate.daysBetween(from: latest, to: date)
                if elapsed > 0 && elapsed < intervalDays {
                    let coveredUntil = LocalDate.shift(latest, by: intervalDays - 1)
                    let wait = intervalDays - elapsed
                    return IntervalStatus(
                        due: false,
                        state: "covered",
                        label: wait == 1 ? "Covered through today · due tomorrow" : "Covered until \(LocalDate.shortDateLabel(coveredUntil))",
                        scheduleLabel: scheduleLabel
                    )
                }
            }
            return IntervalStatus(
                due: true,
                state: "due",
                label: intervalDays == 1 ? "Due today" : "Due today (\(intervalDays)-day window)",
                scheduleLabel: scheduleLabel
            )
        }
    }
}

// MARK: - Habit Scoring (matches src/domain/scoring.ts & dayView)

struct HabitDayRow: Identifiable, Sendable {
    let habit: LocalHabit
    let settings: HabitSettings
    let entry: HabitProgressEntry?
    let count: Int
    let fraction: Double
    let startedDate: String?
    let intervalStatus: IntervalStatus?

    var id: String { habit.id }
    var isCompleted: Bool { fraction >= 1.0 }
    var isOffDay: Bool {
        if let intervalStatus { return !intervalStatus.due }
        return false
    }
}

struct DaySummary: Sendable {
    let rows: [HabitDayRow]
    let score: Double?
    let completed: Int
    let total: Int
}

enum HabitScoring {
    static func progressFraction(type: TrackingType, count: Int, target: Int) -> Double {
        guard target > 0 else { return 0 }
        let effectiveTarget = type == .boolean ? 1 : target
        return min(1.0, max(0.0, Double(count) / Double(effectiveTarget)))
    }

    static func settingsOn(habit: LocalHabit, day: String) -> HabitSettings? {
        habit.settings.first { item in
            item.from <= day && (item.until == nil || day < item.until!)
        }
    }

    static func startedDate(habitId: String, progress: [HabitProgressEntry]) -> String? {
        progress
            .filter { $0.habitId == habitId && $0.count > 0 }
            .map(\.date)
            .min()
    }

    static func dayView(data: TrackerData, day: String, includeHidden: Bool = false) -> DaySummary {
        var rows: [HabitDayRow] = []
        for habit in data.habits {
            if !includeHidden && habit.hidden == true { continue }
            guard let settings = settingsOn(habit: habit, day: day), settings.active else {
                continue
            }
            let entry = data.progress.first { $0.habitId == habit.id && $0.date == day }
            let count = entry?.count ?? 0
            let fraction = progressFraction(
                type: settings.effectiveType,
                count: count,
                target: settings.target
            )
            let firstDate = startedDate(habitId: habit.id, progress: data.progress)
            var status: IntervalStatus?
            if settings.trackingType == .interval, let interval = settings.interval {
                let completedPrior = data.progress
                    .filter { $0.habitId == habit.id && $0.date < day && $0.count >= $0.targetSnapshot }
                    .map(\.date)
                status = IntervalRules.statusOn(config: interval, date: day, completedPriorDates: completedPrior)
            }
            rows.append(HabitDayRow(
                habit: habit,
                settings: settings,
                entry: entry,
                count: count,
                fraction: fraction,
                startedDate: firstDate,
                intervalStatus: status
            ))
        }

        // Unstarted habits stay out of the denominator; interval habits use Option B (due day only).
        let eligible = rows.filter { row in
            guard let start = row.startedDate, day >= start else { return false }
            if let status = row.intervalStatus { return status.due }
            return true
        }
        guard !eligible.isEmpty else {
            return DaySummary(rows: rows, score: nil, completed: 0, total: 0)
        }

        let sum = eligible.reduce(0.0) { $0 + $1.fraction }
        let score = min(100.0, max(0.0, 100.0 * (sum / Double(eligible.count))))
        let completed = eligible.filter { $0.fraction == 1.0 }.count
        return DaySummary(rows: rows, score: score, completed: completed, total: eligible.count)
    }

    static func sortedRows(_ rows: [HabitDayRow], sort: SortPreference?, moveCompletedToBottom: Bool) -> [HabitDayRow] {
        let pref = sort ?? SortPreference(by: .custom, order: .asc)
        var result = rows

        switch pref.by {
        case .custom:
            if pref.order == .desc { result.reverse() }
        case .name:
            result.sort {
                let cmp = $0.habit.name.localizedCaseInsensitiveCompare($1.habit.name)
                return pref.order == .asc ? (cmp == .orderedAscending) : (cmp == .orderedDescending)
            }
        case .start:
            result.sort {
                let a = $0.habit.createdAt
                let b = $1.habit.createdAt
                return pref.order == .asc ? (a < b) : (a > b)
            }
        case .progress:
            result.sort {
                if $0.fraction == $1.fraction {
                    return $0.habit.name.localizedCaseInsensitiveCompare($1.habit.name) == .orderedAscending
                }
                return pref.order == .asc ? ($0.fraction < $1.fraction) : ($0.fraction > $1.fraction)
            }
        }

        if moveCompletedToBottom {
            let incomplete = result.filter { !$0.isCompleted }
            let complete = result.filter { $0.isCompleted }
            result = incomplete + complete
        }
        return result
    }
}

// MARK: - Quit Rules (matches src/features/quit/model.ts)

enum QuitDayState: String, Sendable {
    case untracked
    case confirmed
    case presumed
    case pending
    case missed
    case reset
}

enum QuitScoring {
    static let milestones = [1, 3, 7, 14, 21, 30, 45, 60, 90, 180, 365]

    static func isDeleted(_ quit: Quit) -> Bool {
        quit.deleted.last?.until == nil && !quit.deleted.isEmpty
    }

    static func deletedOn(_ quit: Quit, day: String) -> Bool {
        quit.deleted.contains { period in
            period.from <= day && (period.until == nil || day < period.until!)
        }
    }

    static func dayState(_ quit: Quit, day: String, today: String) -> QuitDayState {
        if day > today || day < quit.start.date || deletedOn(quit, day: day) {
            return .untracked
        }
        if quit.resets.contains(where: { $0.date == day }) {
            return .reset
        }
        if quit.mode == .automatic {
            return .presumed
        }
        if quit.checkins.contains(day) {
            return .confirmed
        }
        return day == today ? .pending : .missed
    }

    static func runStart(_ quit: Quit) -> QuitEvent {
        quit.resets.last ?? quit.start
    }

    static func currentDays(_ quit: Quit, today: String) -> Int {
        if quit.mode == .automatic {
            return max(0, LocalDate.daysBetween(from: runStart(quit).date, to: today))
        }
        let floor = quit.resets.last?.date
        var day = quit.checkins.contains(today) ? today : LocalDate.previous(today)
        var count = 0
        while (floor == nil || day > floor!) && dayState(quit, day: day, today: today) == .confirmed {
            count += 1
            day = LocalDate.previous(day)
        }
        return count
    }

    static func bestDays(_ quit: Quit, today: String) -> Int {
        if quit.mode == .automatic {
            let starts = [quit.start] + quit.resets
            var best = 0
            for (idx, start) in starts.enumerated() {
                let endDay = idx + 1 < starts.count ? starts[idx + 1].date : today
                best = max(best, LocalDate.daysBetween(from: start.date, to: endDay))
            }
            return best
        }
        var best = 0
        var run = 0
        var last: String?
        for day in quit.checkins {
            if dayState(quit, day: day, today: today) != .confirmed {
                run = 0
                last = nil
                continue
            }
            if let l = last, LocalDate.previous(day) == l {
                run += 1
            } else {
                run = 1
            }
            last = day
            best = max(best, run)
        }
        return best
    }

    static func nextMilestone(days: Int) -> Int? {
        milestones.first { $0 > days }
    }

    static func earnedMilestones(best: Int) -> [Int] {
        milestones.filter { $0 <= best }
    }

    static func totals(_ quit: Quit, today: String) -> (successful: Int, slips: Int) {
        var successful = 0
        var day = quit.start.date
        let slipDays = Set(quit.resets.map(\.date))
        while day < today {
            let state = dayState(quit, day: day, today: today)
            if state == .confirmed || state == .presumed {
                successful += 1
            }
            day = LocalDate.next(day)
        }
        if dayState(quit, day: today, today: today) == .confirmed {
            successful += 1
        }
        return (successful, slipDays.count)
    }

    static func daySummary(quits: [Quit], day: String, today: String) -> (score: Double?, onTrack: Int, total: Int) {
        var total = 0
        var onTrack = 0
        for quit in quits {
            if quit.hidden == true { continue }
            let state = dayState(quit, day: day, today: today)
            if state == .untracked || state == .pending { continue }
            total += 1
            if state == .confirmed || state == .presumed {
                onTrack += 1
            }
        }
        let score = total > 0 ? (100.0 * Double(onTrack) / Double(total)) : nil
        return (score, onTrack, total)
    }
}
