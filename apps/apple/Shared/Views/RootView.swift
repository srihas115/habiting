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
    @Environment(\.scenePhase) private var scenePhase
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
        #if os(iOS)
        .onChange(of: scenePhase, initial: true) { _, phase in
            if phase == .active && (!store.isSignedIn || store.data != nil) {
                store.updateWidgets()
            }
        }
        #endif
        .preferredColorScheme(store.appearance.colorScheme)
        .task(id: store.token) {
            if store.isSignedIn && store.data == nil {
                await store.refresh()
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: .habitingSelectTab)) { note in
            if let raw = note.object as? String, let tab = AppTab(rawValue: raw) {
                selectedTab = tab
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: .habitingSyncNow)) { _ in
            Task { await store.refresh() }
        }
    }

    @ViewBuilder
    private var mainWorkspace: some View {
        #if os(macOS)
        NavigationSplitView {
            VStack(spacing: 0) {
                List(AppTab.allCases, selection: $selectedTab) { tab in
                    Label(tab.title, systemImage: tab.systemImage)
                        .tag(tab)
                }
                .listStyle(.sidebar)

                Divider()

                HStack {
                    Text(store.email?.isEmpty == false ? store.email! : "Signed in")
                        .font(.system(size: 12))
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                        .lineLimit(1)
                        .truncationMode(.middle)
                    Spacer()
                    if store.isSyncing {
                        ProgressView()
                            .controlSize(.small)
                    }
                }
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
            }
            .navigationTitle("habiting")
            .frame(minWidth: 205)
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
