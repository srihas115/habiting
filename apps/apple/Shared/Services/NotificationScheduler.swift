import Foundation
import UserNotifications

/// Schedules daily local OS notifications (iOS & macOS) in the user's configured IANA timezone.
/// Hidden habits are excluded so their names never appear in lock-screen notifications.
enum NotificationScheduler {
    private static let identifierPrefix = "habiting.reminder."

    static func authorizationStatus() async -> UNAuthorizationStatus {
        await withCheckedContinuation { continuation in
            UNUserNotificationCenter.current().getNotificationSettings { settings in
                continuation.resume(returning: settings.authorizationStatus)
            }
        }
    }

    static func requestAuthorization() async -> Bool {
        do {
            return try await UNUserNotificationCenter.current().requestAuthorization(
                options: [.alert, .sound, .badge]
            )
        } catch {
            return false
        }
    }

    static func sendTestNotification() {
        let content = UNMutableNotificationContent()
        content.title = "habiting reminder test"
        content.body = "Reminders are ready for your scheduled habits and check-ins."
        content.sound = .default

        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let request = UNNotificationRequest(
            identifier: "\(identifierPrefix)test",
            content: content,
            trigger: trigger
        )
        UNUserNotificationCenter.current().add(request)
    }

    static func removeAllReminders() {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { requests in
            let ids = requests
                .map(\.identifier)
                .filter { $0.hasPrefix(identifierPrefix) }
            if !ids.isEmpty {
                center.removePendingNotificationRequests(withIdentifiers: ids)
            }
        }
    }

    static func sync(data: TrackerData?, today: String) {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { existing in
            let oldIds = existing
                .map(\.identifier)
                .filter { $0.hasPrefix(identifierPrefix) }
            if !oldIds.isEmpty {
                center.removePendingNotificationRequests(withIdentifiers: oldIds)
            }

            guard let data,
                  data.preferences?.notificationsEnabled == true else {
                return
            }

            let timeZone = TimeZone(identifier: data.timeZone) ?? .current
            for habit in data.habits {
                if habit.hidden == true { continue }
                guard let settings = HabitScoring.settingsOn(habit: habit, day: today),
                      settings.active else {
                    continue
                }

                if settings.trackingType == .checklist {
                    for item in settings.items ?? [] {
                        guard let time = item.reminderTime,
                              let (hour, minute) = parseHHMM(time) else {
                            continue
                        }
                        scheduleDaily(
                            center: center,
                            id: "\(identifierPrefix)\(habit.id).\(item.id)",
                            title: "\(habit.name) — \(item.label)",
                            body: "Time for this check-in.",
                            hour: hour,
                            minute: minute,
                            timeZone: timeZone
                        )
                    }
                } else if let time = settings.reminderTime,
                          let (hour, minute) = parseHHMM(time) {
                    scheduleDaily(
                        center: center,
                        id: "\(identifierPrefix)\(habit.id)",
                        title: habit.name,
                        body: "Time to log today’s progress.",
                        hour: hour,
                        minute: minute,
                        timeZone: timeZone
                    )
                }
            }
        }
    }

    static func scheduledCount(data: TrackerData?, today: String) -> Int {
        guard let data else { return 0 }
        var count = 0
        for habit in data.habits where habit.hidden != true {
            guard let settings = HabitScoring.settingsOn(habit: habit, day: today),
                  settings.active else { continue }
            if settings.trackingType == .checklist {
                count += (settings.items ?? []).filter { $0.reminderTime != nil }.count
            } else if settings.reminderTime != nil {
                count += 1
            }
        }
        return count
    }

    private static func scheduleDaily(
        center: UNUserNotificationCenter,
        id: String,
        title: String,
        body: String,
        hour: Int,
        minute: Int,
        timeZone: TimeZone
    ) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default

        var components = DateComponents()
        components.hour = hour
        components.minute = minute
        components.timeZone = timeZone

        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
        let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
        center.add(request)
    }

    private static func parseHHMM(_ raw: String) -> (Int, Int)? {
        let parts = raw.split(separator: ":")
        guard parts.count == 2,
              let hour = Int(parts[0]),
              let minute = Int(parts[1]),
              (0...23).contains(hour),
              (0...59).contains(minute) else {
            return nil
        }
        return (hour, minute)
    }
}
