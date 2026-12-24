import SwiftUI

enum AppTab: String, CaseIterable, Identifiable {
    case habits
    case quit
    case progress
    case settings

    var id: String { rawValue }

    var title: String {
        switch self {
        case .habits: return "Habits"
        case .quit: return "Quit"
        case .progress: return "Progress"
        case .settings: return "Settings"
        }
    }

    var systemImage: String {
        switch self {
        case .habits: return "checkmark.circle"
        case .quit: return "shield.checkmark"
        case .progress: return "chart.bar"
        case .settings: return "gearshape"
        }
    }
}

struct RootView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var selectedTab: AppTab = .habits

    var body: some View {
        Group {
            if !store.isSignedIn {
                LoginView()
            } else if store.requiresPinUnlock {
                PinLockView()
            } else {
                mainWorkspace
            }
        }
        .preferredColorScheme(store.appearance.colorScheme)
        .task(id: store.token) {
            if store.isSignedIn && store.data == nil {
                await store.refresh()
            }
        }
    }

    @ViewBuilder
    private var mainWorkspace: some View {
        #if os(macOS)
        NavigationSplitView {
            List(AppTab.allCases, selection: $selectedTab) { tab in
                Label(tab.title, systemImage: tab.systemImage)
                    .tag(tab)
            }
            .navigationTitle("habiting")
            .frame(minWidth: 190)
        } detail: {
            tabContent(selectedTab)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(HabitingTheme.background)
        }
        .tint(selectedTab == .quit ? HabitingTheme.quitProgress : HabitingTheme.primary)
        #else
        TabView(selection: $selectedTab) {
            ForEach(AppTab.allCases) { tab in
                NavigationStack {
                    tabContent(tab)
                }
                .tabItem {
                    Label(tab.title, systemImage: tab.systemImage)
                }
                .tag(tab)
            }
        }
        .tint(selectedTab == .quit ? HabitingTheme.quitProgress : HabitingTheme.primary)
        #endif
    }

    @ViewBuilder
    private func tabContent(_ tab: AppTab) -> some View {
        switch tab {
        case .habits:
            HabitsView()
        case .quit:
            QuitView()
        case .progress:
            ProgressCalendarView()
        case .settings:
            SettingsView()
        }
    }
}
