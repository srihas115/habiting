import Foundation

struct HabitSnapshot: Codable, Sendable {
    let expires: Date
    let completed: Int
    let total: Int
    let scores: [Double?] // Oldest first. Nil means no habits due.
    let weekdays: [String]

    private static let key = "habitSnapshot.v1"
    private static var defaults: UserDefaults? {
        UserDefaults(suiteName: "group.app.habiting.ios")
    }

    static func read(at date: Date) -> Self? {
        guard let bytes = defaults?.data(forKey: key),
              let value = try? JSONDecoder().decode(Self.self, from: bytes),
              value.expires > date, value.scores.count == 7, value.weekdays.count == 7
        else { return nil }
        return value
    }

    static func save(_ snapshot: Self?) {
        defaults?.set(snapshot.flatMap { try? JSONEncoder().encode($0) }, forKey: key)
    }
}
