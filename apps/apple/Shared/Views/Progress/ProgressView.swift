import SwiftUI

struct ProgressCalendarView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var displayedYear: Int
    @State private var displayedMonth: Int
    @State private var inspectedDay: String?

    init() {
        let comps = Calendar.current.dateComponents([.year, .month], from: Date())
        _displayedYear = State(initialValue: comps.year ?? 2026)
        _displayedMonth = State(initialValue: comps.month ?? 1)
    }

    private let weekdayHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    private let columns = Array(repeating: GridItem(.flexible(), spacing: 6), count: 7)

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                monthHeader

                PaperPanel {
                    VStack(spacing: 12) {
                        LazyVGrid(columns: columns, spacing: 6) {
                            ForEach(weekdayHeaders, id: \.self) { label in
                                Text(label)
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundStyle(HabitingTheme.foregroundMuted)
                                    .frame(maxWidth: .infinity)
                            }
                        }

                        calendarGrid
                    }
                    .padding(16)
                }

                if let day = inspectedDay ?? Optional(store.today) {
                    dayDetailPanel(day: day)
                }
            }
            .padding(20)
            .frame(maxWidth: 820)
            .frame(maxWidth: .infinity)
        }
        .background(HabitingTheme.background)
        .navigationTitle("Progress")
        .refreshable {
            await store.refresh()
        }
    }

    private var monthHeader: some View {
        HStack {
            Button {
                shiftMonth(by: -1)
            } label: {
                Image(systemName: "chevron.left")
                    .frame(width: 36, height: 36)
                    .background(HabitingTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 8, style: .continuous).stroke(HabitingTheme.border, lineWidth: 1))
            }
            .buttonStyle(.plain)

            Spacer()

            Text(LocalDate.monthTitle(year: displayedYear, month: displayedMonth))
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(HabitingTheme.foreground)

            Spacer()

            Button {
                shiftMonth(by: 1)
            } label: {
                Image(systemName: "chevron.right")
                    .frame(width: 36, height: 36)
                    .background(HabitingTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 8, style: .continuous).stroke(HabitingTheme.border, lineWidth: 1))
            }
            .buttonStyle(.plain)
        }
    }

    private var calendarGrid: some View {
        let days = LocalDate.daysInMonth(year: displayedYear, month: displayedMonth)
        let leadingEmpty = max(0, LocalDate.firstWeekdayOfMonth(year: displayedYear, month: displayedMonth) - 1)
        let today = store.today
        let data = store.data

        return LazyVGrid(columns: columns, spacing: 8) {
            ForEach(0..<leadingEmpty, id: \.self) { _ in
                Color.clear.frame(height: 42)
            }

            ForEach(days, id: \.self) { day in
                let habitScore = data.flatMap { HabitScoring.dayView(data: $0, day: day).score }
                let quitScore = data.flatMap { QuitScoring.daySummary(quits: $0.quits ?? [], day: day, today: today).score }
                let dayNum = String(Int(day.suffix(2)) ?? 1)

                Button {
                    inspectedDay = day
                } label: {
                    CalendarDayRing(
                        habitScore: day <= today ? habitScore : nil,
                        quitScore: day <= today ? quitScore : nil,
                        dayNumber: dayNum,
                        isSelected: inspectedDay == day,
                        isToday: day == today
                    )
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func dayDetailPanel(day: String) -> some View {
        let today = store.today
        let habitSummary = store.data.map { HabitScoring.dayView(data: $0, day: day) }
        let quitSummary = store.data.map { QuitScoring.daySummary(quits: $0.quits ?? [], day: day, today: today) }
        let eligibleHabits = (habitSummary?.rows ?? []).filter { row in
            guard let start = row.startedDate, day >= start else { return false }
            if let status = row.intervalStatus { return status.due }
            return true
        }
        let completedHabits = eligibleHabits.filter { $0.fraction >= 1.0 }
        let incompleteHabits = eligibleHabits.filter { $0.fraction < 1.0 }

        return PaperPanel {
            VStack(alignment: .leading, spacing: 12) {
                EyebrowLabel(LocalDate.displayLabel(day, today: today))
                Text(day)
                    .font(.system(size: 13))
                    .monospacedDigit()
                    .foregroundStyle(HabitingTheme.foregroundMuted)

                HairlineDivider()

                HStack(spacing: 24) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Habits")
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                        if let score = habitSummary?.score {
                            Text(String(format: "%.2f%%", score))
                                .font(.system(size: 22, weight: .semibold))
                                .monospacedDigit()
                                .foregroundStyle(HabitingTheme.habitProgress)
                            Text("\(habitSummary?.completed ?? 0) of \(habitSummary?.total ?? 0)")
                                .font(.system(size: 12))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                        } else {
                            Text("—")
                                .font(.system(size: 22, weight: .semibold))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                        }
                    }

                    VStack(alignment: .leading, spacing: 4) {
                        Text("Quits")
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(HabitingTheme.foregroundMuted)
                        if let qScore = quitSummary?.score {
                            Text(String(format: "%.2f%%", qScore))
                                .font(.system(size: 22, weight: .semibold))
                                .monospacedDigit()
                                .foregroundStyle(HabitingTheme.quitProgress)
                            Text("\(quitSummary?.onTrack ?? 0) of \(quitSummary?.total ?? 0) on track")
                                .font(.system(size: 12))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                        } else {
                            Text("—")
                                .font(.system(size: 22, weight: .semibold))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                        }
                    }

                    Spacer()
                }

                if !completedHabits.isEmpty {
                    HairlineDivider()
                    VStack(alignment: .leading, spacing: 4) {
                        Text("What went well")
                            .font(.system(size: 13, weight: .semibold))
                        ForEach(completedHabits) { row in
                            Text(habitDetailLine(row))
                                .font(.system(size: 13))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                        }
                    }
                }

                if !incompleteHabits.isEmpty {
                    HairlineDivider()
                    VStack(alignment: .leading, spacing: 4) {
                        Text("What didn't go well")
                            .font(.system(size: 13, weight: .semibold))
                        ForEach(incompleteHabits) { row in
                            Text(habitDetailLine(row))
                                .font(.system(size: 13))
                                .foregroundStyle(HabitingTheme.foregroundMuted)
                        }
                    }
                }
            }
            .padding(16)
        }
    }

    private func habitDetailLine(_ row: HabitDayRow) -> String {
        let goal = row.settings.effectiveType
        if goal == .timer {
            return "\(row.habit.name) (\(LocalDate.formatDuration(row.count)) / \(LocalDate.formatDuration(row.settings.target)))"
        }
        if goal == .counter {
            let unitText = row.settings.unit.isEmpty ? "" : " \(row.settings.unit)"
            return "\(row.habit.name) (\(row.count)/\(row.settings.target)\(unitText))"
        }
        if goal == .checklist {
            let items = row.entry?.itemsSnapshot ?? row.settings.items ?? []
            let checked = Set(row.entry?.checkedItems ?? [])
            let missed = items.filter { !checked.contains($0.id) }.map(\.label)
            if row.fraction < 1.0 && !missed.isEmpty {
                return "\(row.habit.name) (\(row.count)/\(row.settings.target) — missed \(missed.joined(separator: ", ")))"
            }
            return "\(row.habit.name) (\(row.count)/\(row.settings.target))"
        }
        return row.habit.name
    }

    private func shiftMonth(by delta: Int) {
        var newMonth = displayedMonth + delta
        var newYear = displayedYear
        while newMonth < 1 {
            newMonth += 12
            newYear -= 1
        }
        while newMonth > 12 {
            newMonth -= 12
            newYear += 1
        }
        displayedMonth = newMonth
        displayedYear = newYear
    }
}
