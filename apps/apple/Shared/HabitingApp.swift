import SwiftUI

extension Notification.Name {
    static let habitingSelectTab = Notification.Name("habiting.selectTab")
    static let habitingNewHabit = Notification.Name("habiting.newHabit")
    static let habitingSyncNow = Notification.Name("habiting.syncNow")
}

@main
struct HabitingApp: App {
    @StateObject private var store = TrackerStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .onOpenURL { url in
                    store.handleIncomingURL(url)
                }
        }
        #if os(macOS)
        .defaultSize(width: 1024, height: 720)
        .commands {
            CommandGroup(after: .newItem) {
                Button("New Habit") {
                    NotificationCenter.default.post(name: .habitingSelectTab, object: AppTab.habits.rawValue)
                    NotificationCenter.default.post(name: .habitingNewHabit, object: nil)
                }
                .keyboardShortcut("n", modifiers: .command)

                Button("Sync Now") {
                    NotificationCenter.default.post(name: .habitingSyncNow, object: nil)
                }
                .keyboardShortcut("r", modifiers: .command)
            }

            CommandMenu("Navigate") {
                Button("Habits") {
                    NotificationCenter.default.post(name: .habitingSelectTab, object: AppTab.habits.rawValue)
                }
                .keyboardShortcut("1", modifiers: .command)

                Button("Quit") {
                    NotificationCenter.default.post(name: .habitingSelectTab, object: AppTab.quit.rawValue)
                }
                .keyboardShortcut("2", modifiers: .command)

                Button("Progress") {
                    NotificationCenter.default.post(name: .habitingSelectTab, object: AppTab.progress.rawValue)
                }
                .keyboardShortcut("3", modifiers: .command)

                Button("Settings") {
                    NotificationCenter.default.post(name: .habitingSelectTab, object: AppTab.settings.rawValue)
                }
                .keyboardShortcut("4", modifiers: .command)
            }
        }
        #endif
    }
}
