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

        return PaperPanel {
            VStack(alignment: .leading, spacing: 10) {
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
                            Text("\(Int(score.rounded()))%")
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
                            Text("\(Int(qScore.rounded()))%")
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
            }
            .padding(16)
        }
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
