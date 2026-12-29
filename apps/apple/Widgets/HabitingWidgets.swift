import SwiftUI
import UIKit
import WidgetKit

struct Entry: TimelineEntry {
    let date: Date
    let snapshot: HabitSnapshot?
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry {
        Entry(date: .now, snapshot: HabitSnapshot(
            expires: .distantFuture, completed: 3, total: 4,
            scores: [60, 80, 100, nil, 50, 100, 75],
            weekdays: ["M", "T", "W", "T", "F", "S", "S"]))
    }

    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : Entry(date: .now, snapshot: .read(at: .now)))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let now = Date()
        let value = HabitSnapshot.read(at: now)
        var entries = [Entry(date: now, snapshot: value)]
        if let value { entries.append(Entry(date: value.expires, snapshot: nil)) }
        completion(Timeline(entries: entries, policy: .never))
    }
}

private let widgetAccent = Color(UIColor { traits in
    traits.userInterfaceStyle == .dark
        ? UIColor(red: 0xA7 / 255.0, green: 0xC9 / 255.0, blue: 0x57 / 255.0, alpha: 1.0)
        : UIColor(red: 0x38 / 255.0, green: 0x66 / 255.0, blue: 0x41 / 255.0, alpha: 1.0)
})

struct SummaryView: View {
    let entry: Entry
    let weekly: Bool

    var body: some View {
        Group {
            if let value = entry.snapshot {
                VStack(spacing: 6) {
                    Text(weekly ? "Last 7 days" : "Today").font(.headline)
                    if weekly {
                        HStack(alignment: .bottom, spacing: 6) {
                            ForEach(value.scores.indices, id: \.self) { i in
                                let score = value.scores[i]
                                VStack(spacing: 3) {
                                    Text(score.map { "\(Int($0.rounded()))%" } ?? "–")
                                        .font(.caption2.monospacedDigit())
                                    GeometryReader { proxy in
                                        Capsule().fill(.secondary.opacity(0.14))
                                            .overlay(alignment: .bottom) {
                                                Capsule().fill(i == 6 ? widgetAccent : widgetAccent.opacity(0.65))
                                                    .frame(height: proxy.size.height * (score ?? 0) / 100)
                                            }
                                    }.frame(width: 12)
                                    Text(value.weekdays[i]).font(.caption.bold())
                                }.frame(maxWidth: .infinity)
                            }
                        }
                    } else {
                        let score = value.scores.last ?? nil
                        ZStack {
                            Circle().stroke(.secondary.opacity(0.15), lineWidth: 7)
                            Circle().trim(from: 0, to: (score ?? 0) / 100)
                                .stroke(widgetAccent, style: StrokeStyle(lineWidth: 7, lineCap: .round))
                                .rotationEffect(.degrees(-90))
                            Text(score.map { "\(Int($0.rounded()))%" } ?? "–")
                                .font(.headline.monospacedDigit())
                        }.padding(4)
                        Text(value.total == 0 ? "Nothing due" : "\(value.completed) of \(value.total) done")
                            .font(.caption)
                    }
                }.privacySensitive()
            } else {
                VStack(spacing: 6) {
                    Image(systemName: "circle.dashed").font(.title)
                    Text("Open Habiting").font(.headline)
                    Text("Progress unavailable").font(.caption).foregroundStyle(.secondary)
                }
            }
        }
        .multilineTextAlignment(.center)
        .minimumScaleFactor(0.7)
        .containerBackground(.background, for: .widget)
    }
}

struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HabitingToday", provider: Provider()) { entry in
            SummaryView(entry: entry, weekly: false)
        }
        .configurationDisplayName("Today")
        .description("See today’s habit score and completed count.")
        .supportedFamilies([.systemSmall])
    }
}

struct WeekWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HabitingWeek", provider: Provider()) { entry in
            SummaryView(entry: entry, weekly: true)
        }
        .configurationDisplayName("Last 7 Days")
        .description("Compare daily habit scores through today.")
        .supportedFamilies([.systemMedium])
    }
}

@main
struct HabitingWidgets: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        WeekWidget()
    }
}
