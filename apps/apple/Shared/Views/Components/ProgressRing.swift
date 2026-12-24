import SwiftUI

struct HabitDailyRing: View {
    let score: Double?
    var size: CGFloat = 108
    var lineWidth: CGFloat = 6

    private var fraction: Double {
        guard let score else { return 0 }
        return min(1.0, max(0.0, score / 100.0))
    }

    var body: some View {
        ZStack {
            Circle()
                .stroke(HabitingTheme.surfaceMuted, lineWidth: lineWidth)

            if score != nil {
                Circle()
                    .trim(from: 0, to: fraction)
                    .stroke(
                        HabitingTheme.habitProgress,
                        style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                    .animation(.easeOut(duration: 0.2), value: fraction)
            }
        }
        .frame(width: size, height: size)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(score.map { "\(Int($0.rounded())) percent complete" } ?? "No habits tracked")
    }
}

struct QuitMilestoneRing: View {
    let currentDays: Int
    let nextMilestone: Int?
    var size: CGFloat = 76
    var lineWidth: CGFloat = 4

    private var fraction: Double {
        guard let next = nextMilestone, next > 0 else {
            return currentDays > 0 ? 1.0 : 0.0
        }
        return min(1.0, max(0.0, Double(currentDays) / Double(next)))
    }

    var body: some View {
        ZStack {
            Circle()
                .stroke(HabitingTheme.surfaceMuted, lineWidth: lineWidth)

            Circle()
                .trim(from: 0, to: fraction)
                .stroke(
                    HabitingTheme.quitProgress,
                    style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
                )
                .rotationEffect(.degrees(-90))
                .animation(.easeOut(duration: 0.2), value: fraction)

            VStack(spacing: 0) {
                Text("\(currentDays)")
                    .font(.system(size: 20, weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(HabitingTheme.foreground)
                Text(currentDays == 1 ? "day" : "days")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(HabitingTheme.foregroundMuted)
            }
        }
        .frame(width: size, height: size)
    }
}

struct CalendarDayRing: View {
    let habitScore: Double?
    let quitScore: Double?
    let dayNumber: String
    let isSelected: Bool
    let isToday: Bool

    var body: some View {
        ZStack {
            // Outer ring: Habits
            if let habitScore {
                Circle()
                    .stroke(HabitingTheme.surfaceMuted, lineWidth: 3.5)
                Circle()
                    .trim(from: 0, to: min(1.0, max(0.0, habitScore / 100.0)))
                    .stroke(
                        HabitingTheme.habitProgress,
                        style: StrokeStyle(lineWidth: 3.5, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
            } else {
                Circle()
                    .stroke(
                        HabitingTheme.borderStrong.opacity(0.45),
                        style: StrokeStyle(lineWidth: 1.2, dash: [2, 3])
                    )
            }

            // Inner ring: Quits (if any tracked)
            if let quitScore {
                Circle()
                    .stroke(HabitingTheme.surfaceMuted, lineWidth: 2.5)
                    .padding(5.5)
                Circle()
                    .trim(from: 0, to: min(1.0, max(0.0, quitScore / 100.0)))
                    .stroke(
                        HabitingTheme.quitProgress,
                        style: StrokeStyle(lineWidth: 2.5, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                    .padding(5.5)
            }

            Text(dayNumber)
                .font(.system(size: 12, weight: isToday ? .bold : .medium))
                .monospacedDigit()
                .foregroundStyle(isToday ? HabitingTheme.primary : HabitingTheme.foreground)
        }
        .frame(width: 36, height: 36)
        .padding(3)
        .background(
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .fill(isSelected ? HabitingTheme.habitTint : Color.clear)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .stroke(isSelected ? HabitingTheme.primary : Color.clear, lineWidth: 1.5)
        )
    }
}
