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
    HabitPreset(name: "Meditate", icon: "icon:yoga", trackingType: .counter, target: 10, unit: "minutes"),
    HabitPreset(name: "Journal", icon: "icon:pencil", trackingType: .boolean, target: 1, unit: ""),
]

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
    @State private var startsToday: Bool = true
    @State private var isSaving = false
    @State private var validationError: String?

    init(existing: HabitDayRow?) {
        self.existing = existing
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
                                    target = preset.target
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
                    .pickerStyle(.segmented)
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

                    if trackingType == .counter {
                        Stepper("Target: \(target)", value: $target, in: 1...1000)
                        TextField("Unit (e.g. glasses, pages)", text: $unit)
                    }

                    if trackingType != .checklist {
                        Toggle("Daily reminder", isOn: $reminderEnabled)
                        if reminderEnabled {
                            DatePicker("Reminder time", selection: $reminderDate, displayedComponents: .hourAndMinute)
                        }
                    }
                }

                if trackingType == .checklist {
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
        .frame(minWidth: 420, minHeight: 420)
        #endif
    }

    private func save() async {
        let trimmedName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedName.isEmpty else {
            validationError = "Please enter a habit name."
            return
        }
        let trimmedIcon = icon.trimmingCharacters(in: .whitespacesAndNewlines)
        let formattedReminder: String? = {
            guard reminderEnabled, trackingType != .checklist else { return nil }
            let comps = Calendar.current.dateComponents([.hour, .minute], from: reminderDate)
            return String(format: "%02d:%02d", comps.hour ?? 8, comps.minute ?? 0)
        }()
        let cleanedItems: [ChecklistItem]? = {
            guard trackingType == .checklist else { return nil }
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
        let input = HabitInput(
            name: trimmedName,
            icon: trimmedIcon.isEmpty ? nil : trimmedIcon,
            trackingType: trackingType,
            target: trackingType == .boolean ? 1 : (trackingType == .checklist ? (cleanedItems?.count ?? 1) : max(1, target)),
            unit: trackingType == .counter ? unit.trimmingCharacters(in: .whitespacesAndNewlines) : "",
            reminderTime: formattedReminder,
            items: cleanedItems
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
