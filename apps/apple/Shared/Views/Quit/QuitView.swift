import SwiftUI

struct QuitView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var showingNewSheet = false
    @State private var editingQuit: Quit?
    @State private var historyQuit: Quit?
    @State private var confirmingResetQuit: Quit?
    @State private var deletingQuit: Quit?
    @State private var searchText = ""

    private var activeQuits: [Quit] {
        let query = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let base = (store.data?.quits ?? []).filter { !QuitScoring.isDeleted($0) && $0.hidden != true }
        guard !query.isEmpty else { return base }
        return base.filter { $0.name.lowercased().contains(query) }
    }

    private var confirmResetEnabled: Bool {
        store.data?.preferences?.confirmQuitReset ?? true
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if activeQuits.isEmpty {
                    emptyStatePanel
                } else {
                    ForEach(activeQuits) { quit in
                        quitCard(quit)
                    }
                }
            }
            .padding(20)
            .frame(maxWidth: 820)
            .frame(maxWidth: .infinity)
        }
        .background(HabitingTheme.background)
        .navigationTitle("Quit")
        .searchable(text: $searchText, prompt: "Search quits")
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button {
                    showingNewSheet = true
                } label: {
                    Label("New quit", systemImage: "plus")
                }
            }
        }
        .refreshable {
            await store.refresh()
        }
        .sheet(isPresented: $showingNewSheet) {
            QuitEditorSheet(existing: nil)
        }
        .sheet(item: $editingQuit) { quit in
            QuitEditorSheet(existing: quit)
        }
        .sheet(item: $historyQuit) { quit in
            QuitHistorySheet(quitId: quit.id)
        }
        .confirmationDialog(
            "Start \"\(confirmingResetQuit?.name ?? "")\" again?",
            isPresented: Binding(
                get: { confirmingResetQuit != nil },
                set: { if !$0 { confirmingResetQuit = nil } }
            ),
            titleVisibility: .visible
        ) {
            if let quit = confirmingResetQuit {
                Button("Log slip & start again", role: .destructive) {
                    Task { await store.resetQuit(quitId: quit.id) }
                }
                Button("Cancel", role: .cancel) {}
            }
        } message: {
            Text("Your best run and earned milestones are always preserved.")
        }
        .confirmationDialog(
            "Delete \"\(deletingQuit?.name ?? "")\"?",
            isPresented: Binding(
                get: { deletingQuit != nil },
                set: { if !$0 { deletingQuit = nil } }
            ),
            titleVisibility: .visible
        ) {
            if let quit = deletingQuit {
                Button("Delete quit", role: .destructive) {
                    Task { await store.deleteQuit(quitId: quit.id) }
                }
                Button("Cancel", role: .cancel) {}
            }
        }
    }

    private func quitCard(_ quit: Quit) -> some View {
        let today = store.today
        let days = QuitScoring.currentDays(quit, today: today)
        let best = QuitScoring.bestDays(quit, today: today)
        let nextM = QuitScoring.nextMilestone(days: days)
        let totals = QuitScoring.totals(quit, today: today)
        let checkedToday = quit.checkins.contains(today)

        return PaperPanel {
            VStack(alignment: .leading, spacing: 16) {
                HStack(spacing: 16) {
                    QuitMilestoneRing(currentDays: days, nextMilestone: nextM)

                    VStack(alignment: .leading, spacing: 6) {
                        HStack(spacing: 8) {
                            HabitIconView(icon: quit.icon, fallbackSymbol: "shield.checkmark", accent: HabitingTheme.quitProgress, size: 18)
                            Text(quit.name)
                                .font(.system(size: 18, weight: .semibold))
                                .foregroundStyle(HabitingTheme.foreground)
                        }

                        Text(quit.mode == .automatic ? "Automatic timer" : "Daily check-in")
                            .font(.system(size: 13))
                            .foregroundStyle(HabitingTheme.foregroundMuted)

                        if quit.mode == .automatic {
                            LiveQuitTimerLabel(sinceISO: QuitScoring.runStart(quit).at)
                        }

                        HStack(spacing: 14) {
                            Text("Best: \(best)d")
                            Text("Total: \(totals.successful)d")
                            if let nextM {
                                Text("Next: \(nextM)d")
                            }
                        }
                        .font(.system(size: 12))
                        .monospacedDigit()
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                    }

                    Spacer()

                    Menu {
                        Button("Edit") { editingQuit = quit }
                        Button("History…") { historyQuit = quit }
                        Button("Hide") { Task { await store.setQuitHidden(quitId: quit.id, hidden: true) } }
                        Button("Start again", role: .destructive) {
                            if confirmResetEnabled {
                                confirmingResetQuit = quit
                            } else {
                                Task { await store.resetQuit(quitId: quit.id) }
                            }
                        }
                        Button("Delete", role: .destructive) { deletingQuit = quit }
                    } label: {
                        Image(systemName: "ellipsis")
                            .font(.system(size: 16))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                            .frame(width: 36, height: 36)
                    }
                    .buttonStyle(.plain)
                }

                HairlineDivider()

                HStack(spacing: 12) {
                    if quit.mode == .checkin {
                        Button {
                            Task {
                                await store.toggleQuitCheckin(quitId: quit.id, date: today, checked: !checkedToday)
                            }
                        } label: {
                            HStack(spacing: 6) {
                                Image(systemName: checkedToday ? "checkmark.circle.fill" : "circle")
                                Text(checkedToday ? "Checked in today" : "Check in for today")
                            }
                            .font(.system(size: 14, weight: .semibold))
                            .padding(.horizontal, 14)
                            .padding(.vertical, 10)
                            .background(checkedToday ? HabitingTheme.quitTint : HabitingTheme.quitProgress)
                            .foregroundStyle(checkedToday ? HabitingTheme.quitProgress : HabitingTheme.onQuit)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }

                    Spacer()

                    Button {
                        if confirmResetEnabled {
                            confirmingResetQuit = quit
                        } else {
                            Task { await store.resetQuit(quitId: quit.id) }
                        }
                    } label: {
                        Text("Start again")
                            .font(.system(size: 13, weight: .medium))
                            .padding(.horizontal, 12)
                            .padding(.vertical, 8)
                            .background(HabitingTheme.surfaceMuted)
                            .foregroundStyle(HabitingTheme.foreground)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(20)
        }
    }

    private var emptyStatePanel: some View {
        PaperPanel {
            VStack(spacing: 12) {
                Text("No active quits")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(HabitingTheme.foreground)
                Text("Track smoke-free, alcohol-free, or other streaks with an automatic timer or daily check-ins.")
                    .font(.system(size: 14))
                    .foregroundStyle(HabitingTheme.foregroundMuted)
                    .multilineTextAlignment(.center)
                Button {
                    showingNewSheet = true
                } label: {
                    Text("Add quit")
                        .font(.system(size: 14, weight: .semibold))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(HabitingTheme.quitProgress)
                        .foregroundStyle(HabitingTheme.onQuit)
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                }
                .buttonStyle(.plain)
                .padding(.top, 4)
            }
            .frame(maxWidth: .infinity)
            .padding(32)
        }
    }
}

private struct LiveQuitTimerLabel: View {
    let sinceISO: String

    private var startDate: Date? {
        let f1 = ISO8601DateFormatter()
        f1.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f1.date(from: sinceISO) { return d }
        let f2 = ISO8601DateFormatter()
        f2.formatOptions = [.withInternetDateTime]
        return f2.date(from: sinceISO)
    }

    var body: some View {
        if let startDate {
            TimelineView(.periodic(from: .now, by: 1.0)) { context in
                Text(formattedElapsed(from: startDate, to: context.date))
                    .font(.system(size: 14, weight: .medium))
                    .monospacedDigit()
                    .foregroundStyle(HabitingTheme.quitProgress)
            }
        }
    }

    private func formattedElapsed(from start: Date, to now: Date) -> String {
        let totalSeconds = max(0, Int(now.timeIntervalSince(start)))
        let days = totalSeconds / 86_400
        let hours = (totalSeconds % 86_400) / 3600
        let minutes = (totalSeconds % 3600) / 60
        let seconds = totalSeconds % 60
        return String(format: "%dd %02dh %02dm %02ds", days, hours, minutes, seconds)
    }
}

private struct QuitHistorySheet: View {
    @EnvironmentObject private var store: TrackerStore
    @Environment(\.dismiss) private var dismiss
    let quitId: String

    private var quit: Quit? {
        store.data?.quits?.first { $0.id == quitId }
    }

    var body: some View {
        NavigationStack {
            List {
                if let quit {
                    Section {
                        Text("Started \(quit.start.date)")
                            .font(.system(size: 13))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                    }
                    let sortedResets = quit.resets.sorted { $0.at > $1.at }
                    if sortedResets.isEmpty {
                        Text("No relapses logged.")
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                    } else {
                        Section("Relapses") {
                            ForEach(sortedResets, id: \.at) { reset in
                                HStack {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text("Relapse")
                                            .font(.system(size: 14, weight: .semibold))
                                        Text(reset.date)
                                            .font(.system(size: 12))
                                            .monospacedDigit()
                                            .foregroundStyle(HabitingTheme.foregroundMuted)
                                    }
                                    Spacer()
                                    Button(role: .destructive) {
                                        Task { await store.deleteQuitReset(quitId: quit.id, at: reset.at, date: reset.date) }
                                    } label: {
                                        Label("Delete", systemImage: "trash")
                                            .font(.system(size: 13, weight: .medium))
                                    }
                                    .buttonStyle(.bordered)
                                    .tint(HabitingTheme.danger)
                                }
                            }
                        }
                    }
                }
            }
            .navigationTitle(quit.map { "History — \($0.name)" } ?? "History")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
        #if os(macOS)
        .frame(minWidth: 420, minHeight: 340)
        #endif
    }
}
