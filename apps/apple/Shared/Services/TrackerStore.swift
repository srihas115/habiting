import Combine
import Foundation
#if os(iOS)
import WidgetKit
#endif

@MainActor
final class TrackerStore: ObservableObject {
    static let defaultBaseURL = "https://habiting-git-dev-srihas115-projects.vercel.app"
    private static let tokenKey = "auth_token"
    private static let emailKey = "auth_email"
    private static let baseURLKey = "habiting_base_url"
    private static let appearanceKey = "habiting_appearance"

    // Auth & config
    @Published var token: String?
    @Published var email: String?
    @Published var baseURL: String {
        didSet { UserDefaults.standard.set(baseURL, forKey: Self.baseURLKey) }
    }
    @Published var appearance: AppAppearance {
        didSet { UserDefaults.standard.set(appearance.rawValue, forKey: Self.appearanceKey) }
    }

    // Tracker state
    @Published var document: CloudDocument?
    @Published var data: TrackerData? {
        didSet {
            #if os(iOS)
            updateWidgets()
            #endif
        }
    }

    #if os(iOS)
    func updateWidgets() {
        guard isSignedIn, let data, data.preferences?.pinHash?.isEmpty != false else {
            HabitSnapshot.save(nil)
            WidgetCenter.shared.reloadAllTimelines()
            return
        }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: timeZoneIdentifier) ?? .current
        let now = Date()
        guard let midnight = calendar.dateInterval(of: .day, for: now)?.end else { return }
        let day = LocalDate.at(instant: now, timeZoneIdentifier: calendar.timeZone.identifier)
        let dates = (-6...0).map { LocalDate.shift(day, by: $0) }
        let summaries = dates.map { HabitScoring.dayView(data: data, day: $0) }
        guard let latest = summaries.last else { return }
        let labels = calendar.veryShortWeekdaySymbols
        HabitSnapshot.save(HabitSnapshot(
            expires: midnight, completed: latest.completed, total: latest.total,
            scores: summaries.map(\.score), weekdays: dates.map { labels[LocalDate.weekdayIndex($0)] }
        ))
        WidgetCenter.shared.reloadAllTimelines()
    }
    #endif
    @Published var revision: Int = 0
    @Published var selectedDate: String
    @Published var isLoading = false
    @Published var isSyncing = false
    @Published var isSigningIn = false
    @Published var errorMessage: String?

    // PIN Lock
    @Published var isUnlocked = false
    @Published var isHiddenUnlocked = false

    private let api = APIClient()
    private let authService = AuthService()

    var isSignedIn: Bool {
        guard let token, !token.isEmpty else { return false }
        return true
    }

    var timeZoneIdentifier: String {
        data?.timeZone ?? TimeZone.current.identifier
    }

    var today: String {
        LocalDate.at(instant: Date(), timeZoneIdentifier: timeZoneIdentifier)
    }

    var requiresPinUnlock: Bool {
        guard isSignedIn, let hash = data?.preferences?.pinHash, !hash.isEmpty else {
            return false
        }
        return !isUnlocked
    }

    init() {
        self.token = KeychainStore.load(forKey: Self.tokenKey)
        self.email = KeychainStore.load(forKey: Self.emailKey)
        self.baseURL = UserDefaults.standard.string(forKey: Self.baseURLKey) ?? Self.defaultBaseURL
        let rawAppearance = UserDefaults.standard.string(forKey: Self.appearanceKey) ?? AppAppearance.system.rawValue
        self.appearance = AppAppearance(rawValue: rawAppearance) ?? .system
        self.selectedDate = LocalDate.at(instant: Date(), timeZoneIdentifier: TimeZone.current.identifier)
    }

    // MARK: - Auth

    func signIn() async {
        isSigningIn = true
        errorMessage = nil
        defer { isSigningIn = false }

        do {
            let result = try await authService.signIn(baseURL: baseURL)
            saveCredentials(token: result.token, email: result.email)
            await refresh()
        } catch AuthError.cancelled {
            // User dismissed the sheet; no error banner needed.
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func handleIncomingURL(_ url: URL) {
        guard let result = AuthService.parseCallbackURL(url) else { return }
        saveCredentials(token: result.token, email: result.email)
        Task {
            await refresh()
        }
    }

    private func saveCredentials(token: String, email: String) {
        if self.token != token { data = nil }
        self.token = token
        self.email = email
        KeychainStore.save(token, forKey: Self.tokenKey)
        KeychainStore.save(email, forKey: Self.emailKey)
    }

    func signOut() {
        token = nil
        email = nil
        document = nil
        data = nil
        revision = 0
        isUnlocked = false
        isHiddenUnlocked = false
        errorMessage = nil
        NotificationScheduler.removeAllReminders()
        KeychainStore.delete(forKey: Self.tokenKey)
        KeychainStore.delete(forKey: Self.emailKey)
    }

    // MARK: - Sync

    func refresh() async {
        guard let token, !token.isEmpty else { return }
        isLoading = data == nil
        isSyncing = true
        errorMessage = nil
        defer {
            isLoading = false
            isSyncing = false
        }

        do {
            let doc = try await api.fetchTracker(baseURL: baseURL, token: token)
            guard self.token == token else { return }
            if doc.data == nil {
                let initMutation = CloudMutation.initialize(
                    requestId: UUID().uuidString.lowercased(),
                    timeZone: TimeZone.current.identifier
                )
                let initialized = try await api.mutateTracker(baseURL: baseURL, token: token, mutation: initMutation)
                guard self.token == token else { return }
                applyDocument(initialized)
            } else {
                applyDocument(doc)
            }
        } catch APIError.unauthorized {
            signOut()
            errorMessage = "Your session expired. Please sign in again."
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func applyDocument(_ doc: CloudDocument) {
        let hadData = self.data != nil
        self.document = doc
        self.data = doc.data
        self.revision = doc.revision
        if !hadData, let tz = doc.data?.timeZone {
            self.selectedDate = LocalDate.at(instant: Date(), timeZoneIdentifier: tz)
        }
        NotificationScheduler.sync(data: doc.data, today: today)
    }

    @discardableResult
    func send(_ command: TrackerCommand) async -> Bool {
        guard let token, !token.isEmpty else { return false }
        isSyncing = true
        errorMessage = nil
        defer { isSyncing = false }

        let mutation = CloudMutation.command(
            requestId: UUID().uuidString.lowercased(),
            command: command
        )
        do {
            let doc = try await api.mutateTracker(baseURL: baseURL, token: token, mutation: mutation)
            guard self.token == token else { return false }
            applyDocument(doc)
            return true
        } catch APIError.unauthorized {
            signOut()
            errorMessage = "Your session expired. Please sign in again."
            return false
        } catch {
            errorMessage = error.localizedDescription
            return false
        }
    }

    // MARK: - Habit Actions

    func addHabit(input: HabitInput) async -> Bool {
        await send(.add(expectedToday: today, input: input))
    }

    func editHabit(habitId: String, input: HabitInput, startsToday: Bool) async -> Bool {
        await send(.edit(expectedToday: today, habitId: habitId, input: input, startsToday: startsToday))
    }

    func setHabitActive(habitId: String, active: Bool, startsToday: Bool = true) async {
        await send(.active(expectedToday: today, habitId: habitId, active: active, startsToday: startsToday))
    }

    func toggleBooleanHabit(_ row: HabitDayRow) async {
        let nextChecked = row.count < 1
        let version = row.entry?.version ?? 0
        await send(.check(
            expectedToday: today,
            habitId: row.habit.id,
            date: selectedDate,
            checked: nextChecked,
            expectedVersion: version
        ))
    }

    func toggleChecklistItem(_ row: HabitDayRow, itemId: String) async {
        let checkedSet = Set(row.entry?.checkedItems ?? [])
        let nextChecked = !checkedSet.contains(itemId)
        let version = row.entry?.version ?? 0
        await send(.checkItem(
            expectedToday: today,
            habitId: row.habit.id,
            date: selectedDate,
            itemId: itemId,
            checked: nextChecked,
            expectedVersion: version
        ))
    }

    func deltaHabit(_ row: HabitDayRow, delta: Int) async {
        await send(.delta(
            expectedToday: today,
            habitId: row.habit.id,
            date: selectedDate,
            delta: delta
        ))
    }

    func setTimerSeconds(_ row: HabitDayRow, seconds: Int) async {
        let clamped = max(0, min(row.settings.target, seconds))
        await send(.setSeconds(
            expectedToday: today,
            habitId: row.habit.id,
            date: selectedDate,
            seconds: clamped
        ))
    }

    func setHabitSort(_ sort: SortPreference) async {
        await send(.sort(expectedToday: today, target: .habits, sort: sort))
    }

    func setHabitHidden(habitId: String, hidden: Bool) async {
        await send(.habitHidden(expectedToday: today, habitId: habitId, hidden: hidden))
    }

    func clearAllHabits() async {
        await send(.clearAll(expectedToday: today))
    }

    // MARK: - Quit Actions

    func addQuit(input: QuitInput, mode: QuitMode, startedAt: Date?) async -> Bool {
        let iso: String? = startedAt.map { ISO8601DateFormatter().string(from: $0) }
        return await send(.quitAdd(expectedToday: today, input: input, mode: mode, startedAt: iso))
    }

    func editQuit(quitId: String, input: QuitInput) async -> Bool {
        await send(.quitEdit(expectedToday: today, quitId: quitId, input: input))
    }

    func resetQuit(quitId: String) async {
        await send(.quitReset(expectedToday: today, quitId: quitId))
    }

    func toggleQuitCheckin(quitId: String, date: String, checked: Bool) async {
        await send(.quitCheckin(expectedToday: today, quitId: quitId, date: date, checked: checked))
    }

    func deleteQuit(quitId: String) async {
        await send(.quitDelete(expectedToday: today, quitId: quitId))
    }

    func setQuitHidden(quitId: String, hidden: Bool) async {
        await send(.quitHidden(expectedToday: today, quitId: quitId, hidden: hidden))
    }

    func deleteQuitReset(quitId: String, at: String, date: String) async {
        await send(.quitDeleteReset(expectedToday: today, quitId: quitId, at: at, date: date))
    }

    // MARK: - Settings & Preferences

    func updateTimeZone(_ identifier: String) async {
        await send(.timezone(expectedToday: today, timeZone: identifier))
    }

    func setMoveCompletedToBottom(_ enabled: Bool) async {
        await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: enabled, pinHash: nil))
    }

    func setNotificationsEnabled(_ enabled: Bool) async -> Bool {
        if enabled {
            let granted = await NotificationScheduler.requestAuthorization()
            if !granted {
                errorMessage = "Allow notifications in system Settings to receive habit reminders."
                return false
            }
        }
        let ok = await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, notificationsEnabled: enabled, pinHash: nil))
        NotificationScheduler.sync(data: data, today: today)
        return ok
    }

    func setConfirmQuitReset(_ enabled: Bool) async {
        await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, confirmQuitReset: enabled, pinHash: nil))
    }

    func setShowWhatsNew(_ enabled: Bool) async {
        await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, showWhatsNew: enabled, pinHash: nil))
    }

    func lockApp() {
        isUnlocked = false
        isHiddenUnlocked = false
    }

    func setHiddenPin(pin: String) async -> Bool {
        guard let hash = PinHasher.createHash(pin: pin) else { return false }
        let ok = await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, pinHash: nil, hiddenPasswordHash: .some(hash)))
        if ok { isHiddenUnlocked = false }
        return ok
    }

    func clearHiddenPin() async -> Bool {
        let ok = await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, pinHash: nil, hiddenPasswordHash: .some(nil)))
        if ok { isHiddenUnlocked = false }
        return ok
    }

    func verifyHiddenPin(_ pin: String) -> Bool {
        let stored = data?.preferences?.hiddenPasswordHash ?? data?.preferences?.pinHash
        guard let stored, !stored.isEmpty else {
            isHiddenUnlocked = true
            return true
        }
        let valid = PinHasher.verify(pin: pin, stored: stored)
        if valid { isHiddenUnlocked = true }
        return valid
    }

    func setPin(pin: String) async -> Bool {
        guard let hash = PinHasher.createHash(pin: pin) else { return false }
        let ok = await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, pinHash: .some(hash)))
        if ok { isUnlocked = true }
        return ok
    }

    func clearPin() async -> Bool {
        let ok = await send(.preferences(expectedToday: today, deleteTiming: nil, moveCompletedToBottom: nil, pinHash: .some(nil)))
        if ok { isUnlocked = true }
        return ok
    }

    func verifyPin(_ pin: String) -> Bool {
        guard let hash = data?.preferences?.pinHash else {
            isUnlocked = true
            return true
        }
        let valid = PinHasher.verify(pin: pin, stored: hash)
        if valid {
            isUnlocked = true
        }
        return valid
    }

    func exportBackupJSON() -> String? {
        guard let data else { return nil }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        guard let encoded = try? encoder.encode(data),
              let string = String(data: encoded, encoding: .utf8) else {
            return nil
        }
        return string + "\n"
    }
}
