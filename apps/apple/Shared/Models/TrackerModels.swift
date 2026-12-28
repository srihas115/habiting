import Foundation

// MARK: - Top-level Cloud Document

struct CloudDocument: Codable, Sendable {
    let mode: String?
    let localOwnerKey: String?
    let accountId: String
    let revision: Int
    let data: TrackerData?
    let serverTime: String
}

struct APIErrorResponse: Codable, Sendable {
    let error: String
}

// MARK: - TrackerData (matches src/features/local-tracker/model.ts)

struct TrackerData: Codable, Equatable, Sendable {
    var format: String
    var version: Int
    var timeZone: String
    var createdAt: String?
    var preferences: TrackerPreferences?
    var habits: [LocalHabit]
    var progress: [HabitProgressEntry]
    var quits: [Quit]?
}

struct TrackerPreferences: Codable, Equatable, Sendable {
    var deleteTiming: DeleteTiming?
    var habitSort: SortPreference?
    var quitSort: SortPreference?
    var moveCompletedToBottom: Bool?
    var confirmQuitReset: Bool?
    var notificationsEnabled: Bool?
    var showWhatsNew: Bool?
    var blurOnTabOut: Bool?
    var pinHash: String?
    var hiddenPasswordHash: String?
}

enum DeleteTiming: String, Codable, CaseIterable, Sendable {
    case now
    case tomorrow
    case ask
}

enum SortField: String, Codable, CaseIterable, Sendable {
    case custom
    case start
    case progress
    case name

    var label: String {
        switch self {
        case .custom: return "Custom"
        case .start: return "Start date"
        case .progress: return "Progress"
        case .name: return "Name"
        }
    }
}

enum SortOrder: String, Codable, CaseIterable, Sendable {
    case asc
    case desc

    var label: String {
        switch self {
        case .asc: return "Ascending"
        case .desc: return "Descending"
        }
    }
}

struct SortPreference: Codable, Equatable, Sendable {
    var by: SortField
    var order: SortOrder
}

// MARK: - Habits

struct ChecklistItem: Codable, Equatable, Identifiable, Sendable {
    let id: String
    var label: String
    var reminderTime: String?
}

enum TimerDisplay: String, Codable, CaseIterable, Sendable {
    case countdown
    case stopwatch
    case clock

    var label: String {
        switch self {
        case .countdown: return "Timer"
        case .stopwatch: return "Stopwatch"
        case .clock: return "Clock"
        }
    }
}

struct TimerConfig: Codable, Equatable, Sendable {
    var display: TimerDisplay
    var focusLock: Bool
    var holdToExitSeconds: Int
    var pauseOnHidden: Bool
    var keepLockPastGoal: Bool

    static let `default` = TimerConfig(
        display: .countdown,
        focusLock: true,
        holdToExitSeconds: 15,
        pauseOnHidden: false,
        keepLockPastGoal: false
    )
}

enum IntervalMode: String, Codable, CaseIterable, Sendable {
    case every_days
    case weekly
    case rolling

    var label: String {
        switch self {
        case .every_days: return "Every N days"
        case .weekly: return "Weekly"
        case .rolling: return "Rolling window"
        }
    }
}

enum IntervalGoalType: String, Codable, CaseIterable, Sendable {
    case boolean
    case counter
    case checklist

    var label: String {
        switch self {
        case .boolean: return "Checkbox"
        case .counter: return "Counter"
        case .checklist: return "Checklist"
        }
    }
}

enum IntervalOffDayVisibility: String, Codable, CaseIterable, Sendable {
    case muted
    case hide

    var label: String {
        switch self {
        case .muted: return "Show muted (allow early logging)"
        case .hide: return "Hide until due"
        }
    }
}

struct IntervalConfig: Codable, Equatable, Sendable {
    var mode: IntervalMode
    var intervalDays: Int
    var anchorDate: String
    var daysOfWeek: [Int]
    var goalType: IntervalGoalType
    var offDays: IntervalOffDayVisibility

    static func `default`(anchorDate: String) -> IntervalConfig {
        IntervalConfig(
            mode: .every_days,
            intervalDays: 3,
            anchorDate: anchorDate,
            daysOfWeek: [1, 3, 5],
            goalType: .boolean,
            offDays: .muted
        )
    }
}

enum TrackingType: String, Codable, CaseIterable, Sendable {
    case boolean
    case counter
    case checklist
    case timer
    case interval

    var label: String {
        switch self {
        case .boolean: return "Check-in"
        case .counter: return "Counter"
        case .checklist: return "Checklist"
        case .timer: return "Timer"
        case .interval: return "Interval"
        }
    }
}

struct HabitSettings: Codable, Equatable, Identifiable, Sendable {
    let id: String
    var from: String
    var until: String?
    var active: Bool
    var trackingType: TrackingType
    var target: Int
    var unit: String
    var reminderTime: String?
    var items: [ChecklistItem]?
    var timer: TimerConfig?
    var interval: IntervalConfig?

    var effectiveType: TrackingType {
        if trackingType == .interval {
            switch interval?.goalType ?? .boolean {
            case .boolean: return .boolean
            case .counter: return .counter
            case .checklist: return .checklist
            }
        }
        return trackingType
    }
}

struct LocalHabit: Codable, Equatable, Identifiable, Sendable {
    let id: String
    var name: String
    var icon: String?
    var hidden: Bool?
    var createdAt: String
    var settings: [HabitSettings]
}

struct HabitProgressEntry: Codable, Equatable, Sendable {
    let habitId: String
    let date: String
    let settingsId: String
    var count: Int
    let targetSnapshot: Int
    let typeSnapshot: TrackingType
    let unitSnapshot: String
    var checkedItems: [String]?
    var itemsSnapshot: [ChecklistItem]?
    let recordedTimeZone: String
    var version: Int
    var updatedAt: String
}

// MARK: - Quits (matches src/features/quit/model.ts)

enum QuitMode: String, Codable, CaseIterable, Sendable {
    case automatic
    case checkin

    var label: String {
        switch self {
        case .automatic: return "Automatic timer"
        case .checkin: return "Daily check-in"
        }
    }
}

struct QuitEvent: Codable, Equatable, Sendable {
    let at: String
    let date: String
}

struct QuitDeletedPeriod: Codable, Equatable, Sendable {
    let from: String
    let until: String?
}

struct Quit: Codable, Equatable, Identifiable, Sendable {
    let id: String
    var name: String
    var icon: String?
    var hidden: Bool?
    var mode: QuitMode
    var createdAt: String
    var start: QuitEvent
    var resets: [QuitEvent]
    var checkins: [String]
    var deleted: [QuitDeletedPeriod]
}
