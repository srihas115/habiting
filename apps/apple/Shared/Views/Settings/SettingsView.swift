import SwiftUI
import UniformTypeIdentifiers
import UserNotifications

struct SettingsView: View {
    @EnvironmentObject private var store: TrackerStore

    @State private var showingPinSheet = false
    @State private var editingHiddenPin = false
    @State private var showingHiddenUnlockSheet = false
    @State private var unlockPinInput = ""
    @State private var unlockPinError: String?
    @State private var confirmingClearAll = false
    @State private var newPin = ""
    @State private var confirmPin = ""
    @State private var pinError: String?

    @State private var showingExporter = false
    @State private var backupDocument: BackupJSONDocument?
    @State private var notificationStatus: UNAuthorizationStatus = .notDetermined

    private var commonTimeZones: [String] {
        var zones = [
            TimeZone.current.identifier,
            "UTC",
            "America/Los_Angeles",
            "America/Denver",
            "America/Chicago",
            "America/New_York",
            "Europe/London",
            "Europe/Berlin",
            "Asia/Kolkata",
            "Asia/Tokyo",
            "Australia/Sydney",
        ]
        if let current = store.data?.timeZone, !zones.contains(current) {
            zones.insert(current, at: 0)
        }
        return Array(NSOrderedSet(array: zones).compactMap { $0 as? String })
    }

    var body: some View {
        Form {
            Section("Account") {
                HStack {
                    Text("Signed in as")
                    Spacer()
                    Text(store.email?.isEmpty == false ? store.email! : "Google account")
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                }

                Button("Sync now") {
                    Task { await store.refresh() }
                }

                Button("Sign out", role: .destructive) {
                    store.signOut()
                }
            }

            Section("Preferences") {
                Picker("Appearance", selection: $store.appearance) {
                    ForEach(AppAppearance.allCases) { mode in
                        Text(mode.label).tag(mode)
                    }
                }

                Picker("Timezone", selection: Binding(
                    get: { store.timeZoneIdentifier },
                    set: { newZone in
                        Task { await store.updateTimeZone(newZone) }
                    }
                )) {
                    ForEach(commonTimeZones, id: \.self) { tz in
                        Text(tz).tag(tz)
                    }
                }

                Toggle("Move completed habits to bottom", isOn: Binding(
                    get: { store.data?.preferences?.moveCompletedToBottom ?? false },
                    set: { enabled in
                        Task { await store.setMoveCompletedToBottom(enabled) }
                    }
                ))

                Toggle("Ask before resetting quit streak", isOn: Binding(
                    get: { store.data?.preferences?.confirmQuitReset ?? true },
                    set: { enabled in
                        Task { await store.setConfirmQuitReset(enabled) }
                    }
                ))

                Toggle("Show What’s New popup", isOn: Binding(
                    get: { store.data?.preferences?.showWhatsNew ?? true },
                    set: { enabled in
                        Task { await store.setShowWhatsNew(enabled) }
                    }
                ))
            }

            Section {
                Toggle("Habit reminders", isOn: Binding(
                    get: { store.data?.preferences?.notificationsEnabled ?? false },
                    set: { enabled in
                        Task {
                            _ = await store.setNotificationsEnabled(enabled)
                            notificationStatus = await NotificationScheduler.authorizationStatus()
                        }
                    }
                ))

                let count = NotificationScheduler.scheduledCount(data: store.data, today: store.today)
                Text(count == 0
                    ? "No reminder times set yet. Add a time when creating or editing a habit or check-in."
                    : "\(count) scheduled \(count == 1 ? "reminder" : "reminders") in \(store.timeZoneIdentifier).")
                    .font(.system(size: 13))
                    .foregroundStyle(HabitingTheme.foregroundMuted)

                if notificationStatus == .denied {
                    Text("Notifications are blocked in system Settings.")
                        .font(.system(size: 13))
                        .foregroundStyle(HabitingTheme.danger)
                } else if notificationStatus == .authorized {
                    Button("Send test notification") {
                        NotificationScheduler.sendTestNotification()
                    }
                }
            } header: {
                Text("Notifications")
            }

            Section("Security") {
                let hasPin = !(store.data?.preferences?.pinHash ?? "").isEmpty
                if hasPin {
                    Button("Lock app now") {
                        store.lockApp()
                    }
                    Button("Change 4-digit PIN") {
                        editingHiddenPin = false
                        newPin = ""
                        confirmPin = ""
                        pinError = nil
                        showingPinSheet = true
                    }
                    Button("Remove PIN lock", role: .destructive) {
                        Task { await store.clearPin() }
                    }
                } else {
                    Button("Set 4-digit PIN lock") {
                        editingHiddenPin = false
                        newPin = ""
                        confirmPin = ""
                        pinError = nil
                        showingPinSheet = true
                    }
                }

                let hasHiddenPin = !(store.data?.preferences?.hiddenPasswordHash ?? "").isEmpty
                if hasHiddenPin {
                    Button("Change Hidden items PIN") {
                        editingHiddenPin = true
                        newPin = ""
                        confirmPin = ""
                        pinError = nil
                        showingPinSheet = true
                    }
                    Button("Remove Hidden items PIN", role: .destructive) {
                        Task { await store.clearHiddenPin() }
                    }
                } else {
                    Button("Set Hidden items PIN") {
                        editingHiddenPin = true
                        newPin = ""
                        confirmPin = ""
                        pinError = nil
                        showingPinSheet = true
                    }
                }
            }

            Section("Hidden items") {
                let hiddenHabits = (store.data?.habits ?? []).filter { $0.hidden == true }
                let hiddenQuits = (store.data?.quits ?? []).filter { $0.hidden == true }
                let needsUnlock = !(store.data?.preferences?.hiddenPasswordHash ?? "").isEmpty || !(store.data?.preferences?.pinHash ?? "").isEmpty
                if hiddenHabits.isEmpty && hiddenQuits.isEmpty {
                    Text("No hidden habits or quits.")
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                } else if needsUnlock && !store.isHiddenUnlocked {
                    Button("Unlock Hidden Habits") {
                        unlockPinInput = ""
                        unlockPinError = nil
                        showingHiddenUnlockSheet = true
                    }
                } else {
                    ForEach(hiddenHabits) { habit in
                        HStack {
                            Text(habit.name)
                            Spacer()
                            Button("Unhide") {
                                Task { await store.setHabitHidden(habitId: habit.id, hidden: false) }
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(HabitingTheme.primary)
                        }
                    }
                    ForEach(hiddenQuits) { quit in
                        HStack {
                            Text(quit.name)
                            Spacer()
                            Button("Unhide") {
                                Task { await store.setQuitHidden(quitId: quit.id, hidden: false) }
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(HabitingTheme.quitProgress)
                        }
                    }
                    if needsUnlock {
                        Button("Lock Hidden Habits") {
                            store.isHiddenUnlocked = false
                        }
                    }
                }
            }

            Section("Data & Server") {
                Button("Export JSON backup") {
                    if let json = store.exportBackupJSON() {
                        backupDocument = BackupJSONDocument(content: json)
                        showingExporter = true
                    }
                }
                .disabled(store.data == nil)

                TextField("Server URL", text: $store.baseURL)
                    #if os(iOS)
                    .keyboardType(.URL)
                    .textInputAutocapitalization(.never)
                    #endif
                    .autocorrectionDisabled()

                Button("Reset to dev server") {
                    store.baseURL = TrackerStore.defaultBaseURL
                }
            }

            Section("Danger zone") {
                Button("Delete all habits…", role: .destructive) {
                    confirmingClearAll = true
                }
            }
        }
        .navigationTitle("Settings")
        #if os(macOS)
        .formStyle(.grouped)
        #endif
        .task {
            notificationStatus = await NotificationScheduler.authorizationStatus()
        }
        .fileExporter(
            isPresented: $showingExporter,
            document: backupDocument,
            contentType: .json,
            defaultFilename: "habiting-backup-\(store.today)"
        ) { _ in }
        .sheet(isPresented: $showingPinSheet) {
            NavigationStack {
                Form {
                    Section("4-Digit PIN") {
                        SecureField("Enter 4-digit PIN", text: $newPin)
                            #if os(iOS)
                            .keyboardType(.numberPad)
                            #endif
                        SecureField("Confirm PIN", text: $confirmPin)
                            #if os(iOS)
                            .keyboardType(.numberPad)
                            #endif
                    }
                    if let pinError {
                        Section {
                            Text(pinError)
                                .foregroundStyle(HabitingTheme.danger)
                                .font(.system(size: 13))
                        }
                    }
                }
                .navigationTitle(editingHiddenPin ? "Hidden Items PIN" : "App PIN")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Cancel") { showingPinSheet = false }
                    }
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Save") {
                            Task {
                                guard PinHasher.isValidPin(newPin) else {
                                    pinError = "PIN must be 4 digits."
                                    return
                                }
                                guard newPin == confirmPin else {
                                    pinError = "PINs do not match."
                                    return
                                }
                                let saved = editingHiddenPin
                                    ? await store.setHiddenPin(pin: newPin)
                                    : await store.setPin(pin: newPin)
                                if saved {
                                    showingPinSheet = false
                                } else {
                                    pinError = store.errorMessage ?? "Unable to save PIN."
                                }
                            }
                        }
                    }
                }
            }
            #if os(macOS)
            .frame(minWidth: 360, minHeight: 260)
            #endif
        }
        .sheet(isPresented: $showingHiddenUnlockSheet) {
            NavigationStack {
                Form {
                    Section("Enter your Hidden items PIN") {
                        SecureField("4-digit PIN", text: $unlockPinInput)
                            #if os(iOS)
                            .keyboardType(.numberPad)
                            #endif
                            .onChange(of: unlockPinInput) { _, next in
                                let filtered = String(next.filter(\.isNumber).prefix(4))
                                if filtered != next { unlockPinInput = filtered }
                                if filtered.count == 4 {
                                    if store.verifyHiddenPin(filtered) {
                                        showingHiddenUnlockSheet = false
                                    } else {
                                        unlockPinError = "Incorrect PIN. Try again."
                                        unlockPinInput = ""
                                    }
                                }
                            }
                    }
                    if let unlockPinError {
                        Section {
                            Text(unlockPinError)
                                .foregroundStyle(HabitingTheme.danger)
                                .font(.system(size: 13))
                        }
                    }
                }
                .navigationTitle("Unlock Hidden Habits")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Cancel") { showingHiddenUnlockSheet = false }
                    }
                }
            }
            #if os(macOS)
            .frame(minWidth: 340, minHeight: 220)
            #endif
        }
        .confirmationDialog(
            "Delete all habits permanently?",
            isPresented: $confirmingClearAll,
            titleVisibility: .visible
        ) {
            Button("Delete all habits", role: .destructive) {
                Task { await store.clearAllHabits() }
            }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("This removes every habit and all recorded habit history.")
        }
    }
}

struct BackupJSONDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var content: String

    init(content: String) {
        self.content = content
    }

    init(configuration: ReadConfiguration) throws {
        if let data = configuration.file.regularFileContents,
           let text = String(data: data, encoding: .utf8) {
            self.content = text
        } else {
            self.content = ""
        }
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: Data(content.utf8))
    }
}
