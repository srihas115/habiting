import Foundation

// MARK: - Inputs

struct HabitInput: Codable, Sendable {
    let name: String
    let icon: String?
    let trackingType: TrackingType
    let target: Int
    let unit: String
    let reminderTime: String?
    let items: [ChecklistItem]?
    let timer: TimerConfig?
    let interval: IntervalConfig?

    enum CodingKeys: String, CodingKey {
        case name, icon, trackingType, target, unit, reminderTime, items, timer, interval
    }

    init(
        name: String,
        icon: String?,
        trackingType: TrackingType,
        target: Int,
        unit: String,
        reminderTime: String? = nil,
        items: [ChecklistItem]? = nil,
        timer: TimerConfig? = nil,
        interval: IntervalConfig? = nil
    ) {
        self.name = name
        self.icon = icon
        self.trackingType = trackingType
        self.target = target
        self.unit = unit
        self.reminderTime = reminderTime
        self.items = items
        self.timer = timer
        self.interval = interval
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        let isChecklist = trackingType == .checklist || (trackingType == .interval && interval?.goalType == .checklist)
        try container.encode(name, forKey: .name)
        if let icon, !icon.isEmpty {
            try container.encode(icon, forKey: .icon)
        }
        try container.encode(trackingType, forKey: .trackingType)
        try container.encode(target, forKey: .target)
        try container.encode(unit, forKey: .unit)
        if let reminderTime, !reminderTime.isEmpty, !isChecklist {
            try container.encode(reminderTime, forKey: .reminderTime)
        }
        if let items, isChecklist {
            try container.encode(items, forKey: .items)
        }
        if let timer, trackingType == .timer {
            try container.encode(timer, forKey: .timer)
        }
        if let interval, trackingType == .interval {
            try container.encode(interval, forKey: .interval)
        }
    }
}

struct QuitInput: Codable, Sendable {
    let name: String
    let icon: String?

    enum CodingKeys: String, CodingKey {
        case name, icon
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(name, forKey: .name)
        if let icon, !icon.isEmpty {
            try container.encode(icon, forKey: .icon)
        }
    }
}

// MARK: - Mutations (matches src/features/cloud-tracker/contracts.ts)

enum CloudMutation: Encodable, Sendable {
    case initialize(requestId: String, timeZone: String)
    case command(requestId: String, command: TrackerCommand)
    case `import`(requestId: String, data: TrackerData, expectedRevision: Int)

    enum CodingKeys: String, CodingKey {
        case type, requestId, timeZone, command, data, expectedRevision
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        switch self {
        case .initialize(let requestId, let timeZone):
            try container.encode("initialize", forKey: .type)
            try container.encode(requestId, forKey: .requestId)
            try container.encode(timeZone, forKey: .timeZone)
        case .command(let requestId, let command):
            try container.encode("command", forKey: .type)
            try container.encode(requestId, forKey: .requestId)
            try container.encode(command, forKey: .command)
        case .import(let requestId, let data, let expectedRevision):
            try container.encode("import", forKey: .type)
            try container.encode(requestId, forKey: .requestId)
            try container.encode(data, forKey: .data)
            try container.encode(expectedRevision, forKey: .expectedRevision)
        }
    }
}

enum TrackerCommand: Encodable, Sendable {
    case add(expectedToday: String, input: HabitInput)
    case edit(expectedToday: String, habitId: String, input: HabitInput, startsToday: Bool?)
    case active(expectedToday: String, habitId: String, active: Bool, startsToday: Bool?)
    case delta(expectedToday: String, habitId: String, date: String, delta: Int)
    case check(expectedToday: String, habitId: String, date: String, checked: Bool, expectedVersion: Int)
    case checkItem(expectedToday: String, habitId: String, date: String, itemId: String, checked: Bool, expectedVersion: Int)
    case setSeconds(expectedToday: String, habitId: String, date: String, seconds: Int)
    case timezone(expectedToday: String, timeZone: String)
    case preferences(
        expectedToday: String,
        deleteTiming: DeleteTiming?,
        moveCompletedToBottom: Bool?,
        confirmQuitReset: Bool? = nil,
        notificationsEnabled: Bool? = nil,
        showWhatsNew: Bool? = nil,
        blurOnTabOut: Bool? = nil,
        pinHash: String??,
        hiddenPasswordHash: String?? = nil
    )
    case habitHidden(expectedToday: String, habitId: String, hidden: Bool)
    case quitHidden(expectedToday: String, quitId: String, hidden: Bool)
    case sort(expectedToday: String, target: SortTarget, sort: SortPreference)
    case reorder(expectedToday: String, target: SortTarget, ids: [String])
    case clearAll(expectedToday: String)
    case purge(expectedToday: String, habitIds: [String])
    case quitAdd(expectedToday: String, input: QuitInput, mode: QuitMode, startedAt: String?)
    case quitEdit(expectedToday: String, quitId: String, input: QuitInput)
    case quitReset(expectedToday: String, quitId: String)
    case quitUndoReset(expectedToday: String, quitId: String, at: String)
    case quitDeleteReset(expectedToday: String, quitId: String, at: String, date: String)
    case quitCheckin(expectedToday: String, quitId: String, date: String, checked: Bool)
    case quitDelete(expectedToday: String, quitId: String)
    case quitRestore(expectedToday: String, quitId: String)
    case quitPurge(expectedToday: String, quitIds: [String])

    enum SortTarget: String, Encodable, Sendable {
        case habits
        case quits
    }

    enum CodingKeys: String, CodingKey {
        case type, expectedToday, input, habitId, startsToday, active
        case date, delta, checked, itemId, seconds, expectedVersion, timeZone
        case deleteTiming, moveCompletedToBottom, confirmQuitReset, notificationsEnabled, showWhatsNew, blurOnTabOut, pinHash, hiddenPasswordHash
        case target, sort, ids, habitIds, hidden
        case mode, startedAt, quitId, at, quitIds
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        switch self {
        case .add(let expectedToday, let input):
            try c.encode("add", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(input, forKey: .input)
        case .edit(let expectedToday, let habitId, let input, let startsToday):
            try c.encode("edit", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(input, forKey: .input)
            if let startsToday { try c.encode(startsToday, forKey: .startsToday) }
        case .active(let expectedToday, let habitId, let active, let startsToday):
            try c.encode("active", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(active, forKey: .active)
            if let startsToday { try c.encode(startsToday, forKey: .startsToday) }
        case .delta(let expectedToday, let habitId, let date, let delta):
            try c.encode("delta", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(date, forKey: .date)
            try c.encode(delta, forKey: .delta)
        case .check(let expectedToday, let habitId, let date, let checked, let expectedVersion):
            try c.encode("check", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(date, forKey: .date)
            try c.encode(checked, forKey: .checked)
            try c.encode(expectedVersion, forKey: .expectedVersion)
        case .checkItem(let expectedToday, let habitId, let date, let itemId, let checked, let expectedVersion):
            try c.encode("checkItem", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(date, forKey: .date)
            try c.encode(itemId, forKey: .itemId)
            try c.encode(checked, forKey: .checked)
            try c.encode(expectedVersion, forKey: .expectedVersion)
        case .setSeconds(let expectedToday, let habitId, let date, let seconds):
            try c.encode("setSeconds", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(date, forKey: .date)
            try c.encode(seconds, forKey: .seconds)
        case .timezone(let expectedToday, let timeZone):
            try c.encode("timezone", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(timeZone, forKey: .timeZone)
        case .preferences(let expectedToday, let deleteTiming, let moveCompletedToBottom, let confirmQuitReset, let notificationsEnabled, let showWhatsNew, let blurOnTabOut, let pinHash, let hiddenPasswordHash):
            try c.encode("preferences", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            if let deleteTiming { try c.encode(deleteTiming, forKey: .deleteTiming) }
            if let moveCompletedToBottom { try c.encode(moveCompletedToBottom, forKey: .moveCompletedToBottom) }
            if let confirmQuitReset { try c.encode(confirmQuitReset, forKey: .confirmQuitReset) }
            if let notificationsEnabled { try c.encode(notificationsEnabled, forKey: .notificationsEnabled) }
            if let showWhatsNew { try c.encode(showWhatsNew, forKey: .showWhatsNew) }
            if let blurOnTabOut { try c.encode(blurOnTabOut, forKey: .blurOnTabOut) }
            if let pinHash {
                if let value = pinHash {
                    try c.encode(value, forKey: .pinHash)
                } else {
                    try c.encodeNil(forKey: .pinHash)
                }
            }
            if let hiddenPasswordHash {
                if let value = hiddenPasswordHash {
                    try c.encode(value, forKey: .hiddenPasswordHash)
                } else {
                    try c.encodeNil(forKey: .hiddenPasswordHash)
                }
            }
        case .habitHidden(let expectedToday, let habitId, let hidden):
            try c.encode("habitHidden", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitId, forKey: .habitId)
            try c.encode(hidden, forKey: .hidden)
        case .quitHidden(let expectedToday, let quitId, let hidden):
            try c.encode("quitHidden", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
            try c.encode(hidden, forKey: .hidden)
        case .sort(let expectedToday, let target, let sort):
            try c.encode("sort", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(target, forKey: .target)
            try c.encode(sort, forKey: .sort)
        case .reorder(let expectedToday, let target, let ids):
            try c.encode("reorder", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(target, forKey: .target)
            try c.encode(ids, forKey: .ids)
        case .clearAll(let expectedToday):
            try c.encode("clearAll", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
        case .purge(let expectedToday, let habitIds):
            try c.encode("purge", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(habitIds, forKey: .habitIds)
        case .quitAdd(let expectedToday, let input, let mode, let startedAt):
            try c.encode("quitAdd", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(input, forKey: .input)
            try c.encode(mode, forKey: .mode)
            if let startedAt { try c.encode(startedAt, forKey: .startedAt) }
        case .quitEdit(let expectedToday, let quitId, let input):
            try c.encode("quitEdit", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
            try c.encode(input, forKey: .input)
        case .quitReset(let expectedToday, let quitId):
            try c.encode("quitReset", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
        case .quitUndoReset(let expectedToday, let quitId, let at):
            try c.encode("quitUndoReset", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
            try c.encode(at, forKey: .at)
        case .quitDeleteReset(let expectedToday, let quitId, let at, let date):
            try c.encode("quitDeleteReset", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
            try c.encode(at, forKey: .at)
            try c.encode(date, forKey: .date)
        case .quitCheckin(let expectedToday, let quitId, let date, let checked):
            try c.encode("quitCheckin", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
            try c.encode(date, forKey: .date)
            try c.encode(checked, forKey: .checked)
        case .quitDelete(let expectedToday, let quitId):
            try c.encode("quitDelete", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
        case .quitRestore(let expectedToday, let quitId):
            try c.encode("quitRestore", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitId, forKey: .quitId)
        case .quitPurge(let expectedToday, let quitIds):
            try c.encode("quitPurge", forKey: .type)
            try c.encode(expectedToday, forKey: .expectedToday)
            try c.encode(quitIds, forKey: .quitIds)
        }
    }
}
