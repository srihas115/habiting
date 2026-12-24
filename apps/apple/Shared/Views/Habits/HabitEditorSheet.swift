import SwiftUI

struct HabitEditorSheet: View {
    @EnvironmentObject private var store: TrackerStore
    @Environment(\.dismiss) private var dismiss

    let existing: HabitDayRow?

    @State private var name: String = ""
    @State private var icon: String = ""
    @State private var trackingType: TrackingType = .boolean
    @State private var target: Int = 1
    @State private var unit: String = ""
    @State private var startsToday: Bool = true
    @State private var isSaving = false
    @State private var validationError: String?

    init(existing: HabitDayRow?) {
        self.existing = existing
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Details") {
                    TextField("Habit name", text: $name)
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
                        } else if target < 2 {
                            target = 8
                        }
                    }

                    if trackingType == .counter {
                        Stepper("Target: \(target)", value: $target, in: 1...1000)
                        TextField("Unit (e.g. glasses, pages)", text: $unit)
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
        let input = HabitInput(
            name: trimmedName,
            icon: trimmedIcon.isEmpty ? nil : trimmedIcon,
            trackingType: trackingType,
            target: trackingType == .boolean ? 1 : max(1, target),
            unit: trackingType == .boolean ? "" : unit.trimmingCharacters(in: .whitespacesAndNewlines)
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
