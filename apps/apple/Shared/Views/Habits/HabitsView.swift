import SwiftUI

struct HabitsView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var showingNewSheet = false
    @State private var editingHabit: HabitDayRow?
    @State private var deletingHabit: HabitDayRow?

    private var summary: DaySummary {
        guard let data = store.data else {
            return DaySummary(rows: [], score: nil, completed: 0, total: 0)
        }
        return HabitScoring.dayView(data: data, day: store.selectedDate)
    }

    private var sortedRows: [HabitDayRow] {
        HabitScoring.sortedRows(
            summary.rows,
            sort: store.data?.preferences?.habitSort,
            moveCompletedToBottom: store.data?.preferences?.moveCompletedToBottom ?? false
        )
    }

    private var canGoForward: Bool {
        store.selectedDate < store.today
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                headerBar

                if let error = store.errorMessage {
                    errorBanner(error)
                }

                scoreSummaryPanel

                if store.isLoading && store.data == nil {
                    ProgressView("Loading habits...")
                        .frame(maxWidth: .infinity, minHeight: 160)
                } else if sortedRows.isEmpty {
                    emptyStatePanel
                } else {
                    habitsListPanel
                }
            }
            .padding(20)
            .frame(maxWidth: 820)
            .frame(maxWidth: .infinity)
        }
        .background(HabitingTheme.background)
        .navigationTitle("Habits")
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                sortMenu
                Button {
                    showingNewSheet = true
                } label: {
                    Label("New habit", systemImage: "plus")
                }
            }
        }
        .refreshable {
            await store.refresh()
        }
        .sheet(isPresented: $showingNewSheet) {
            HabitEditorSheet(existing: nil)
        }
        .sheet(item: $editingHabit) { row in
            HabitEditorSheet(existing: row)
        }
        .confirmationDialog(
            "Delete \"\(deletingHabit?.habit.name ?? "")\"?",
            isPresented: Binding(
                get: { deletingHabit != nil },
                set: { if !$0 { deletingHabit = nil } }
            ),
            titleVisibility: .visible
        ) {
            if let target = deletingHabit {
                Button("Remove from today", role: .destructive) {
                    Task { await store.setHabitActive(habitId: target.habit.id, active: false, startsToday: true) }
                }
                Button("Remove starting tomorrow") {
                    Task { await store.setHabitActive(habitId: target.habit.id, active: false, startsToday: false) }
                }
                Button("Cancel", role: .cancel) {}
            }
        } message: {
            Text("Past days keep their recorded history.")
        }
    }

    private var headerBar: some View {
        HStack(spacing: 12) {
            Button {
                store.selectedDate = LocalDate.shift(store.selectedDate, by: -1)
            } label: {
                Image(systemName: "chevron.left")
                    .frame(width: 36, height: 36)
                    .background(HabitingTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 8, style: .continuous).stroke(HabitingTheme.border, lineWidth: 1))
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Previous day")

            VStack(alignment: .leading, spacing: 2) {
                Text(LocalDate.displayLabel(store.selectedDate, today: store.today))
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(HabitingTheme.foreground)
                Text(store.selectedDate)
                    .font(.system(size: 12))
                    .monospacedDigit()
                    .foregroundStyle(HabitingTheme.foregroundMuted)
            }

            Spacer()

            if store.selectedDate != store.today {
                Button("Today") {
                    store.selectedDate = store.today
                }
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(HabitingTheme.primary)
                .buttonStyle(.plain)
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(HabitingTheme.habitTint)
                .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
            }

            Button {
                if canGoForward {
                    store.selectedDate = LocalDate.shift(store.selectedDate, by: 1)
                }
            } label: {
                Image(systemName: "chevron.right")
                    .frame(width: 36, height: 36)
                    .background(HabitingTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 8, style: .continuous).stroke(HabitingTheme.border, lineWidth: 1))
            }
            .buttonStyle(.plain)
            .disabled(!canGoForward)
            .opacity(canGoForward ? 1 : 0.4)
            .accessibilityLabel("Next day")
        }
    }

    private var scoreSummaryPanel: some View {
        PaperPanel {
            HStack(spacing: 24) {
                HabitDailyRing(score: summary.score, size: 104, lineWidth: 6)

                VStack(alignment: .leading, spacing: 6) {
                    EyebrowLabel("Daily Progress")
                    if let score = summary.score {
                        Text("\(Int(score.rounded()))%")
                            .font(.system(size: 44, weight: .medium))
                            .monospacedDigit()
                            .tracking(-1.2)
                            .foregroundStyle(HabitingTheme.foreground)
                        Text("\(summary.completed) of \(summary.total) completed")
                            .font(.system(size: 14))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                    } else {
                        Text("—")
                            .font(.system(size: 44, weight: .medium))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                        Text("No habits scheduled for this day")
                            .font(.system(size: 14))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                    }
                }

                Spacer()
            }
            .padding(20)
        }
    }

    private var habitsListPanel: some View {
        PaperPanel {
            LazyVStack(spacing: 0) {
                ForEach(Array(sortedRows.enumerated()), id: \.element.id) { index, row in
                    habitRow(row)
                    if index < sortedRows.count - 1 {
                        HairlineDivider()
                            .padding(.leading, 16)
                    }
                }
            }
        }
    }

    private func habitRow(_ row: HabitDayRow) -> some View {
        HStack(spacing: 14) {
            HabitIconView(
                icon: row.habit.icon,
                fallbackSymbol: row.settings.trackingType == .boolean
                    ? "checkmark.circle"
                    : row.settings.trackingType == .checklist
                        ? "checklist"
                        : "number.circle",
                accent: row.isCompleted ? HabitingTheme.primary : HabitingTheme.foregroundMuted
            )

            VStack(alignment: .leading, spacing: 4) {
                Text(row.habit.name)
                    .font(.system(size: 16, weight: .medium))
                    .foregroundStyle(HabitingTheme.foreground)

                if row.settings.trackingType == .counter || row.settings.trackingType == .checklist {
                    let unitText = row.settings.trackingType == .counter && !row.settings.unit.isEmpty ? " \(row.settings.unit)" : ""
                    Text("\(row.count) / \(row.settings.target)\(unitText)")
                        .font(.system(size: 13))
                        .monospacedDigit()
                        .foregroundStyle(row.isCompleted ? HabitingTheme.primary : HabitingTheme.foregroundMuted)

                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Capsule()
                                .fill(HabitingTheme.surfaceMuted)
                            Capsule()
                                .fill(HabitingTheme.habitProgress)
                                .frame(width: geo.size.width * row.fraction)
                        }
                    }
                    .frame(height: 4)
                    .frame(maxWidth: 180)

                    if row.settings.trackingType == .checklist {
                        let items = row.entry?.itemsSnapshot ?? row.settings.items ?? []
                        let checked = Set(row.entry?.checkedItems ?? [])
                        VStack(alignment: .leading, spacing: 6) {
                            ForEach(items) { item in
                                let isDone = checked.contains(item.id)
                                Button {
                                    Task { await store.toggleChecklistItem(row, itemId: item.id) }
                                } label: {
                                    HStack(spacing: 8) {
                                        Image(systemName: isDone ? "checkmark.square.fill" : "square")
                                            .foregroundStyle(isDone ? HabitingTheme.primary : HabitingTheme.borderStrong)
                                        Text(item.label)
                                            .font(.system(size: 14, weight: .medium))
                                            .foregroundStyle(HabitingTheme.foreground)
                                        if let time = item.reminderTime {
                                            Text(time)
                                                .font(.system(size: 12))
                                                .monospacedDigit()
                                                .foregroundStyle(HabitingTheme.foregroundMuted)
                                        }
                                    }
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 8)
                                    .background(isDone ? HabitingTheme.habitTint : HabitingTheme.surfaceMuted)
                                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        .padding(.top, 4)
                    }
                } else {
                    Text(row.isCompleted ? "Done" : "Not done")
                        .font(.system(size: 13))
                        .foregroundStyle(row.isCompleted ? HabitingTheme.primary : HabitingTheme.foregroundMuted)
                }
                if let time = row.settings.reminderTime, row.settings.trackingType != .checklist {
                    Text("Reminder \(time)")
                        .font(.system(size: 12))
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                }
            }

            Spacer(minLength: 8)

            if row.settings.trackingType == .boolean {
                Button {
                    Task { await store.toggleBooleanHabit(row) }
                } label: {
                    Image(systemName: row.isCompleted ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 26, weight: .medium))
                        .foregroundStyle(row.isCompleted ? HabitingTheme.primary : HabitingTheme.borderStrong)
                        .frame(width: 44, height: 44)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(row.isCompleted ? "Mark \(row.habit.name) incomplete" : "Mark \(row.habit.name) complete")
            } else if row.settings.trackingType == .counter {
                HStack(spacing: 6) {
                    Button {
                        Task { await store.deltaHabit(row, delta: -1) }
                    } label: {
                        Image(systemName: "minus")
                            .font(.system(size: 15, weight: .semibold))
                            .frame(width: 40, height: 40)
                            .background(HabitingTheme.surfaceMuted)
                            .foregroundStyle(HabitingTheme.foreground)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)
                    .disabled(row.count <= 0)
                    .opacity(row.count <= 0 ? 0.4 : 1)
                    .accessibilityLabel("Decrease \(row.habit.name)")

                    Button {
                        Task { await store.deltaHabit(row, delta: 1) }
                    } label: {
                        Image(systemName: "plus")
                            .font(.system(size: 15, weight: .semibold))
                            .frame(width: 40, height: 40)
                            .background(row.isCompleted ? HabitingTheme.habitTint : HabitingTheme.primary)
                            .foregroundStyle(row.isCompleted ? HabitingTheme.primary : HabitingTheme.onPrimary)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)
                    .disabled(row.count >= row.settings.target)
                    .opacity(row.count >= row.settings.target ? 0.5 : 1)
                    .accessibilityLabel("Increase \(row.habit.name)")
                }
            }

            Menu {
                Button("Edit") {
                    editingHabit = row
                }
                Button("Delete", role: .destructive) {
                    deletingHabit = row
                }
            } label: {
                Image(systemName: "ellipsis")
                    .font(.system(size: 16))
                    .foregroundStyle(HabitingTheme.foregroundMuted)
                    .frame(width: 32, height: 44)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Actions for \(row.habit.name)")
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .contentShape(Rectangle())
        .contextMenu {
            Button("Edit") { editingHabit = row }
            Button("Delete", role: .destructive) { deletingHabit = row }
        }
    }

    private var emptyStatePanel: some View {
        PaperPanel {
            VStack(spacing: 12) {
                Text("No habits for this day")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(HabitingTheme.foreground)
                Text("Add a checkbox or counter habit to start tracking proportional daily progress.")
                    .font(.system(size: 14))
                    .foregroundStyle(HabitingTheme.foregroundMuted)
                    .multilineTextAlignment(.center)
                Button {
                    showingNewSheet = true
                } label: {
                    Text("Add habit")
                        .font(.system(size: 14, weight: .semibold))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(HabitingTheme.primary)
                        .foregroundStyle(HabitingTheme.onPrimary)
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                }
                .buttonStyle(.plain)
                .padding(.top, 4)
            }
            .frame(maxWidth: .infinity)
            .padding(32)
        }
    }

    private var sortMenu: some View {
        let current = store.data?.preferences?.habitSort ?? SortPreference(by: .custom, order: .asc)
        return Menu {
            ForEach(SortField.allCases, id: \.self) { field in
                Button {
                    let nextOrder: SortOrder = (current.by == field && current.order == .asc) ? .desc : .asc
                    Task { await store.setHabitSort(SortPreference(by: field, order: nextOrder)) }
                } label: {
                    HStack {
                        Text(field.label)
                        if current.by == field {
                            Image(systemName: current.order == .asc ? "arrow.up" : "arrow.down")
                        }
                    }
                }
            }
        } label: {
            Label("Sort", systemImage: "arrow.up.arrow.down")
        }
    }

    private func errorBanner(_ message: String) -> some View {
        HStack(spacing: 10) {
            Image(systemName: "exclamationmark.triangle")
                .foregroundStyle(HabitingTheme.danger)
            Text(message)
                .font(.system(size: 13))
                .foregroundStyle(HabitingTheme.danger)
            Spacer()
        }
        .padding(12)
        .background(HabitingTheme.dangerTint)
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }
}
