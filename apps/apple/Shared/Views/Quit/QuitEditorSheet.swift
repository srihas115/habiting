import SwiftUI

struct QuitEditorSheet: View {
    @EnvironmentObject private var store: TrackerStore
    @Environment(\.dismiss) private var dismiss

    let existing: Quit?

    @State private var name: String = ""
    @State private var icon: String = ""
    @State private var mode: QuitMode = .automatic
    @State private var useCustomStart = false
    @State private var customStartDate = Date()
    @State private var isSaving = false
    @State private var validationError: String?

    var body: some View {
        NavigationStack {
            Form {
                Section("Details") {
                    TextField("What are you quitting?", text: $name)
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
