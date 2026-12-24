import SwiftUI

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
        .defaultSize(width: 980, height: 700)
        #endif
    }
}
