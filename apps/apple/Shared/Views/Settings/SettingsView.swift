import SwiftUI
import UniformTypeIdentifiers
import UserNotifications

struct SettingsView: View {
    @EnvironmentObject private var store: TrackerStore

    @State private var showingPinSheet = false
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
                    Button("Change 4-digit PIN") {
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
                        newPin = ""
                        confirmPin = ""
                        pinError = nil
                        showingPinSheet = true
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
        }
        .navigationTitle("Settings")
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
                .navigationTitle("PIN Lock")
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
                                if await store.setPin(pin: newPin) {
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
