import SwiftUI

private struct HabitPreset: Identifiable {
    let name: String
    let icon: String
    let trackingType: TrackingType
    let target: Int
    let unit: String
    var id: String { name }
}

private let habitPresets: [HabitPreset] = [
    HabitPreset(name: "Reading", icon: "icon:book", trackingType: .counter, target: 10, unit: "pages"),
    HabitPreset(name: "Gym", icon: "icon:barbell", trackingType: .boolean, target: 1, unit: ""),
    HabitPreset(name: "Drink water", icon: "icon:droplet", trackingType: .counter, target: 8, unit: "glasses"),
    HabitPreset(name: "Walk", icon: "icon:walk", trackingType: .counter, target: 30, unit: "minutes"),
    HabitPreset(name: "Meditate", icon: "icon:yoga", trackingType: .timer, target: 600, unit: ""),
    HabitPreset(name: "Journal", icon: "icon:pencil", trackingType: .boolean, target: 1, unit: ""),
]

private let weekdayShort = ["S", "M", "T", "W", "T", "F", "S"]
private let weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

struct HabitEditorSheet: View {
    @EnvironmentObject private var store: TrackerStore
    @Environment(\.dismiss) private var dismiss

    let existing: HabitDayRow?

    @State private var name: String = ""
    @State private var icon: String = ""
    @State private var isCustom: Bool = true
    @State private var trackingType: TrackingType = .boolean
    @State private var target: Int = 1
    @State private var unit: String = ""
    @State private var reminderEnabled: Bool = false
    @State private var reminderDate: Date = Calendar.current.date(bySettingHour: 8, minute: 0, second: 0, of: Date()) ?? Date()
    @State private var checklistItems: [ChecklistItem] = [
        ChecklistItem(id: UUID().uuidString.lowercased(), label: "Morning", reminderTime: "08:00"),
        ChecklistItem(id: UUID().uuidString.lowercased(), label: "Evening", reminderTime: "21:00"),
    ]

    // Timer config
    @State private var timerMinutes: Int = 20
    @State private var timerDisplay: TimerDisplay = .countdown
    @State private var focusLock: Bool = true
    @State private var holdToExitSeconds: Int = 15
    @State private var pauseOnHidden: Bool = false
    @State private var keepLockPastGoal: Bool = false

    // Interval config
    @State private var intervalMode: IntervalMode = .every_days
    @State private var intervalDays: Int = 3
    @State private var intervalAnchor: Date = Date()
    @State private var intervalWeekdays: Set<Int> = [1, 3, 5]
    @State private var intervalGoalType: IntervalGoalType = .boolean
    @State private var intervalOffDays: IntervalOffDayVisibility = .muted

    @State private var startsToday: Bool = true
    @State private var isSaving = false
    @State private var validationError: String?

    init(existing: HabitDayRow?) {
        self.existing = existing
    }

    private var effectiveGoal: TrackingType {
        if trackingType == .interval {
            switch intervalGoalType {
            case .boolean: return .boolean
            case .counter: return .counter
            case .checklist: return .checklist
            }
        }
        return trackingType
    }

    var body: some View {
        NavigationStack {
            Form {
                if existing == nil {
                    Section("Choose a preset or add your own") {
                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 8) {
                            Button {
                                isCustom = true
                                name = ""
                                icon = ""
                                trackingType = .boolean
                                target = 1
                                unit = ""
                            } label: {
                                HStack(spacing: 8) {
                                    Image(systemName: "plus.circle")
                                        .font(.system(size: 14, weight: .medium))
                                        .foregroundStyle(HabitingTheme.primary)
                                    Text("Custom")
                                        .font(.system(size: 13, weight: .medium))
                                        .lineLimit(1)
                                    Spacer(minLength: 0)
                                }
                                .padding(.horizontal, 10)
                                .padding(.vertical, 10)
                                .background(isCustom ? HabitingTheme.habitTint : HabitingTheme.surfaceMuted)
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            }
                            .buttonStyle(.plain)

                            ForEach(habitPresets) { preset in
                                let selected = !isCustom && name.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() == preset.name.lowercased()
                                Button {
                                    isCustom = false
                                    name = preset.name
                                    icon = preset.icon
                                    trackingType = preset.trackingType
                                    if preset.trackingType == .timer {
                                        timerMinutes = max(1, preset.target / 60)
                                    } else {
                                        target = preset.target
                                    }
                                    unit = preset.unit
                                } label: {
                                    HStack(spacing: 8) {
                                        HabitIconView(icon: preset.icon, accent: HabitingTheme.primary, size: 15)
                                        Text(preset.name)
                                            .font(.system(size: 13, weight: .medium))
                                            .lineLimit(1)
                                        Spacer(minLength: 0)
                                    }
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 10)
                                    .background(selected ? HabitingTheme.habitTint : HabitingTheme.surfaceMuted)
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                }

                Section("Details") {
                    if existing != nil || isCustom {
                        TextField("Habit name", text: $name)
                    }
                    TextField("Emoji icon (optional)", text: $icon)
                        .onChange(of: icon) { _, newValue in
                            if newValue.count > 8 {
                                icon = String(newValue.prefix(8))
                            }
                        }

                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(HabitIconView.curatedEmojiChoices, id: \.self) { emoji in
                                Button {
                                    icon = (icon == emoji) ? "" : emoji
                                } label: {
                                    Text(emoji)
                                        .font(.system(size: 20))
                                        .frame(width: 36, height: 36)
                                        .background(icon == emoji ? HabitingTheme.habitTint : HabitingTheme.surfaceMuted)
                                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                                        .overlay(
                                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                                .stroke(icon == emoji ? HabitingTheme.primary : Color.clear, lineWidth: 1.5)
                                        )
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                }

                Section("Tracking") {
                    Picker("Type", selection: $trackingType) {
                        ForEach(TrackingType.allCases, id: \.self) { type in
                            Text(type.label).tag(type)
                        }
                    }
                    .onChange(of: trackingType) { _, newType in
                        if newType == .boolean {
                            target = 1
                            unit = ""
                        } else if newType == .counter && target < 2 {
                            target = 8
                        } else if newType == .checklist {
                            target = checklistItems.count
                        }
                    }

                    if effectiveGoal == .counter {
                        Stepper(
                            trackingType == .interval ? "Interval target: \(target)" : "Target: \(target)",
                            value: $target,
                            in: 1...1000
                        )
                        TextField("Unit (e.g. glasses, pages)", text: $unit)
                    }

                    if effectiveGoal != .checklist {
                        Toggle("Daily reminder", isOn: $reminderEnabled)
                        if reminderEnabled {
                            DatePicker("Reminder time", selection: $reminderDate, displayedComponents: .hourAndMinute)
                        }
                    }
                }

                if trackingType == .timer {
                    Section("Timer & focus lock") {
                        Stepper("Goal: \(timerMinutes) min", value: $timerMinutes, in: 1...1440)
                        Picker("Default view", selection: $timerDisplay) {
                            ForEach(TimerDisplay.allCases, id: \.self) { mode in
                                Text(mode.label).tag(mode)
                            }
                        }
                        Toggle("Focus lock (hold to exit)", isOn: $focusLock)
                        if focusLock {
                            Stepper("Hold to exit: \(holdToExitSeconds)s", value: $holdToExitSeconds, in: 3...60)
                            Toggle("Keep lock active past goal", isOn: $keepLockPastGoal)
                            Toggle("Pause automatically when unfocused", isOn: $pauseOnHidden)
                        }
                    }
                }

                if trackingType == .interval {
                    Section("Interval schedule") {
                        Picker("Schedule mode", selection: $intervalMode) {
                            ForEach(IntervalMode.allCases, id: \.self) { mode in
                                Text(mode.label).tag(mode)
                            }
                        }

                        if intervalMode != .weekly {
                            Stepper(
                                intervalMode == .rolling ? "Window: \(intervalDays) days" : "Every \(intervalDays) days",
                                value: $intervalDays,
                                in: 1...365
                            )
                            HStack(spacing: 6) {
                                ForEach([2, 3, 4, 5, 7, 14, 30], id: \.self) { preset in
                                    Button("\(preset)d") {
                                        intervalDays = preset
                                    }
                                    .buttonStyle(.plain)
                                    .font(.system(size: 12, weight: intervalDays == preset ? .semibold : .regular))
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 5)
                                    .background(intervalDays == preset ? HabitingTheme.habitTint : HabitingTheme.surfaceMuted)
                                    .foregroundStyle(intervalDays == preset ? HabitingTheme.primary : HabitingTheme.foregroundMuted)
                                    .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
                                }
                            }
                            if intervalMode == .every_days {
                                DatePicker("First due date", selection: $intervalAnchor, displayedComponents: .date)
                            }
                        } else {
                            HStack(spacing: 6) {
                                ForEach(0..<7, id: \.self) { day in
                                    let selected = intervalWeekdays.contains(day)
                                    Button {
                                        if selected {
                                            intervalWeekdays.remove(day)
                                        } else {
                                            intervalWeekdays.insert(day)
                                        }
                                    } label: {
                                        Text(weekdayShort[day])
                                            .font(.system(size: 13, weight: .semibold))
                                            .frame(width: 34, height: 34)
                                            .background(selected ? HabitingTheme.primary : HabitingTheme.surfaceMuted)
                                            .foregroundStyle(selected ? HabitingTheme.onPrimary : HabitingTheme.foreground)
                                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityLabel(weekdayNames[day])
                                }
                            }
                        }

                        Picker("Track each due day as", selection: $intervalGoalType) {
                            ForEach(IntervalGoalType.allCases, id: \.self) { goal in
                                Text(goal.label).tag(goal)
                            }
                        }

                        Picker("On off days", selection: $intervalOffDays) {
                            ForEach(IntervalOffDayVisibility.allCases, id: \.self) { mode in
                                Text(mode.label).tag(mode)
                            }
                        }

                        Text("Only due days count toward your daily score — off days never lower your percentage.")
                            .font(.system(size: 12))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                    }
                }

                if effectiveGoal == .checklist {
                    Section("Check-ins") {
                        ForEach(Array(checklistItems.enumerated()), id: \.element.id) { index, _ in
                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    TextField("Label (e.g. Morning)", text: $checklistItems[index].label)
                                    if checklistItems.count > 1 {
                                        Button(role: .destructive) {
                                            checklistItems.remove(at: index)
                                        } label: {
                                            Image(systemName: "trash")
                                        }
                                        .buttonStyle(.plain)
                                    }
                                }
                                TextField(
                                    "Reminder HH:mm (optional, e.g. 08:00)",
                                    text: Binding(
                                        get: { checklistItems[index].reminderTime ?? "" },
                                        set: { next in
                                            let trimmed = next.trimmingCharacters(in: .whitespacesAndNewlines)
                                            checklistItems[index].reminderTime = trimmed.isEmpty ? nil : trimmed
                                        }
                                    )
                                )
                                .font(.system(size: 13))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                            }
                        }
                        if checklistItems.count < 20 {
                            Button("Add check-in") {
                                checklistItems.append(ChecklistItem(id: UUID().uuidString.lowercased(), label: ""))
                            }
                        }
                    }
                }

                if existing != nil {
                    Section("Effective date") {
                        Toggle("Apply changes starting today", isOn: $startsToday)
                    }
                }

                if let validationError {
                    Section {
                        Text(validationError)
                            .foregroundStyle(HabitingTheme.danger)
                            .font(.system(size: 13))
                    }
                }
            }
            #if os(macOS)
            .formStyle(.grouped)
            #endif
            .navigationTitle(existing == nil ? "New Habit" : "Edit Habit")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(isSaving ? "Saving..." : "Save") {
                        Task { await save() }
                    }
                    .disabled(isSaving || name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
            .onAppear {
                if let existing {
                    name = existing.habit.name
                    icon = existing.habit.icon ?? ""
                    trackingType = existing.settings.trackingType
                    target = existing.settings.target
                    unit = existing.settings.unit
                    if let existingItems = existing.settings.items, !existingItems.isEmpty {
                        checklistItems = existingItems
                    }
                    if let timer = existing.settings.timer {
                        timerMinutes = max(1, existing.settings.target / 60)
                        timerDisplay = timer.display
                        focusLock = timer.focusLock
                        holdToExitSeconds = timer.holdToExitSeconds
                        pauseOnHidden = timer.pauseOnHidden
                        keepLockPastGoal = timer.keepLockPastGoal
                    }
                    if let interval = existing.settings.interval {
                        intervalMode = interval.mode
                        intervalDays = interval.intervalDays
                        intervalWeekdays = Set(interval.daysOfWeek)
                        intervalGoalType = interval.goalType
                        intervalOffDays = interval.offDays
                        if let parsed = LocalDate.parseUTCNoon(interval.anchorDate) {
                            intervalAnchor = parsed
                        }
                    }
                    if let time = existing.settings.reminderTime {
                        let parts = time.split(separator: ":")
                        if parts.count == 2, let h = Int(parts[0]), let m = Int(parts[1]),
                           let d = Calendar.current.date(bySettingHour: h, minute: m, second: 0, of: Date()) {
                            reminderDate = d
                            reminderEnabled = true
                        }
                    }
                }
            }
        }
        #if os(macOS)
        .frame(minWidth: 460, minHeight: 500)
        #endif
    }

    private func save() async {
        let trimmedName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedName.isEmpty else {
            validationError = "Please enter a habit name."
            return
        }
        if trackingType == .interval && intervalMode == .weekly && intervalWeekdays.isEmpty {
            validationError = "Select at least one day of the week."
            return
        }
        let trimmedIcon = icon.trimmingCharacters(in: .whitespacesAndNewlines)
        let formattedReminder: String? = {
            guard reminderEnabled, effectiveGoal != .checklist else { return nil }
            let comps = Calendar.current.dateComponents([.hour, .minute], from: reminderDate)
            return String(format: "%02d:%02d", comps.hour ?? 8, comps.minute ?? 0)
        }()
        let cleanedItems: [ChecklistItem]? = {
            guard effectiveGoal == .checklist else { return nil }
            return checklistItems.map { item in
                let label = item.label.trimmingCharacters(in: .whitespacesAndNewlines)
                let time = item.reminderTime?.trimmingCharacters(in: .whitespacesAndNewlines)
                return ChecklistItem(id: item.id, label: label, reminderTime: (time?.isEmpty == false) ? time : nil)
            }
        }()
        if let cleanedItems, cleanedItems.contains(where: { $0.label.isEmpty }) {
            validationError = "Give every check-in a label."
            return
        }
        let timerCfg: TimerConfig? = trackingType == .timer
            ? TimerConfig(
                display: timerDisplay,
                focusLock: focusLock,
                holdToExitSeconds: max(3, min(60, holdToExitSeconds)),
                pauseOnHidden: pauseOnHidden,
                keepLockPastGoal: keepLockPastGoal
            )
            : nil
        let intervalCfg: IntervalConfig? = trackingType == .interval
            ? IntervalConfig(
                mode: intervalMode,
                intervalDays: max(1, min(365, intervalDays)),
                anchorDate: LocalDate.at(instant: intervalAnchor, timeZoneIdentifier: store.timeZoneIdentifier),
                daysOfWeek: Array(intervalWeekdays).sorted(),
                goalType: intervalGoalType,
                offDays: intervalOffDays
            )
            : nil
        let resolvedTarget: Int = {
            switch effectiveGoal {
            case .boolean: return 1
            case .checklist: return cleanedItems?.count ?? 1
            case .timer: return max(60, min(86_400, timerMinutes * 60))
            default: return max(1, target)
            }
        }()
        let input = HabitInput(
            name: trimmedName,
            icon: trimmedIcon.isEmpty ? nil : trimmedIcon,
            trackingType: trackingType,
            target: resolvedTarget,
            unit: effectiveGoal == .counter ? unit.trimmingCharacters(in: .whitespacesAndNewlines) : "",
            reminderTime: formattedReminder,
            items: cleanedItems,
            timer: timerCfg,
            interval: intervalCfg
        )
        isSaving = true
        let ok: Bool
        if let existing {
            ok = await store.editHabit(habitId: existing.habit.id, input: input, startsToday: startsToday)
        } else {
            ok = await store.addHabit(input: input)
        }
        isSaving = false
        if ok {
            dismiss()
        } else {
            validationError = store.errorMessage ?? "Unable to save habit."
        }
    }
}
