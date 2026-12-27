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
    var pinHash: String?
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

enum TrackingType: String, Codable, CaseIterable, Sendable {
    case boolean
    case counter
    case checklist

    var label: String {
        switch self {
        case .boolean: return "Check-in"
        case .counter: return "Counter"
        case .checklist: return "Checklist"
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
    var mode: QuitMode
    var createdAt: String
    var start: QuitEvent
    var resets: [QuitEvent]
    var checkins: [String]
    var deleted: [QuitDeletedPeriod]
}
