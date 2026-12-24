import SwiftUI

private struct QuitPreset: Identifiable {
    let name: String
    let icon: String
    var id: String { name }
}

private let quitPresets: [QuitPreset] = [
    QuitPreset(name: "Smoking", icon: "icon:smoking-no"),
    QuitPreset(name: "Alcohol", icon: "icon:bottle"),
    QuitPreset(name: "Drugs", icon: "icon:pill"),
    QuitPreset(name: "Weed", icon: "icon:leaf"),
    QuitPreset(name: "Porn", icon: "icon:ban"),
    QuitPreset(name: "Video Games", icon: "icon:device-gamepad-2"),
    QuitPreset(name: "Watching TV", icon: "icon:device-tv"),
    QuitPreset(name: "Impulsive Shopping", icon: "icon:shopping-cart"),
    QuitPreset(name: "Social Media", icon: "icon:device-mobile"),
    QuitPreset(name: "Over Eating", icon: "icon:tools-kitchen-2"),
    QuitPreset(name: "Junk", icon: "icon:pizza"),
    QuitPreset(name: "Coffee", icon: "icon:coffee"),
    QuitPreset(name: "Procrastination", icon: "icon:hourglass"),
    QuitPreset(name: "Lie", icon: "icon:messages"),
    QuitPreset(name: "Gambling", icon: "icon:coin"),
    QuitPreset(name: "Sugar", icon: "icon:ice-cream"),
]

struct QuitEditorSheet: View {
    @EnvironmentObject private var store: TrackerStore
    @Environment(\.dismiss) private var dismiss

    let existing: Quit?

    @State private var name: String = ""
    @State private var icon: String = ""
    @State private var isCustom: Bool = true
    @State private var mode: QuitMode = .automatic
    @State private var useCustomStart = false
    @State private var customStartDate = Date()
    @State private var isSaving = false
    @State private var validationError: String?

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
                            } label: {
                                HStack(spacing: 8) {
                                    Image(systemName: "timer")
                                        .font(.system(size: 14, weight: .medium))
                                        .foregroundStyle(HabitingTheme.quitProgress)
                                    Text("Custom")
                                        .font(.system(size: 13, weight: .medium))
                                        .lineLimit(1)
                                    Spacer(minLength: 0)
                                }
                                .padding(.horizontal, 10)
                                .padding(.vertical, 10)
                                .background(isCustom ? HabitingTheme.quitTint : HabitingTheme.surfaceMuted)
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            }
                            .buttonStyle(.plain)

                            ForEach(quitPresets) { preset in
                                let selected = !isCustom && name.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() == preset.name.lowercased()
                                Button {
                                    isCustom = false
                                    name = preset.name
                                    icon = preset.icon
                                } label: {
                                    HStack(spacing: 8) {
                                        HabitIconView(icon: preset.icon, accent: HabitingTheme.quitProgress, size: 15)
                                        Text(preset.name)
                                            .font(.system(size: 13, weight: .medium))
                                            .lineLimit(1)
                                        Spacer(minLength: 0)
                                    }
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 10)
                                    .background(selected ? HabitingTheme.quitTint : HabitingTheme.surfaceMuted)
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
                        TextField("What are you quitting?", text: $name)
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
                                        .background(icon == emoji ? HabitingTheme.quitTint : HabitingTheme.surfaceMuted)
                                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                }

                if existing == nil {
                    Section("Tracking mode") {
                        Picker("Mode", selection: $mode) {
                            ForEach(QuitMode.allCases, id: \.self) { m in
                                Text(m.label).tag(m)
                            }
                        }
                        .pickerStyle(.segmented)

                        if mode == .automatic {
                            Toggle("Backdate start", isOn: $useCustomStart)
                            if useCustomStart {
                                DatePicker("Started", selection: $customStartDate, in: ...Date(), displayedComponents: [.date, .hourAndMinute])
                            }
                        }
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
            .navigationTitle(existing == nil ? "New Quit" : "Edit Quit")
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
                    name = existing.name
                    icon = existing.icon ?? ""
                    mode = existing.mode
                }
            }
        }
        #if os(macOS)
        .frame(minWidth: 420, minHeight: 380)
        #endif
    }

    private func save() async {
        let trimmedName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedName.isEmpty else {
            validationError = "Please enter a name."
            return
        }
        let trimmedIcon = icon.trimmingCharacters(in: .whitespacesAndNewlines)
        let input = QuitInput(name: trimmedName, icon: trimmedIcon.isEmpty ? nil : trimmedIcon)

        isSaving = true
        let ok: Bool
        if let existing {
            ok = await store.editQuit(quitId: existing.id, input: input)
        } else {
            let startedAt = (mode == .automatic && useCustomStart) ? customStartDate : nil
            ok = await store.addQuit(input: input, mode: mode, startedAt: startedAt)
        }
        isSaving = false
        if ok {
            dismiss()
        } else {
            validationError = store.errorMessage ?? "Unable to save quit."
        }
    }
}
