import CryptoKit
import Foundation

/// Matches `src/features/local-tracker/pin.ts`: `<16-hex-salt>:<64-hex-sha256>`.
enum PinHasher {
    static func isValidPin(_ pin: String) -> Bool {
        pin.count == 4 && pin.allSatisfy(\.isNumber)
    }

    static func createHash(pin: String) -> String? {
        guard isValidPin(pin) else { return nil }
        var saltBytes = [UInt8](repeating: 0, count: 8)
        let status = SecRandomCopyBytes(kSecRandomDefault, saltBytes.count, &saltBytes)
        if status != errSecSuccess {
            for idx in saltBytes.indices {
                saltBytes[idx] = UInt8.random(in: 0...255)
            }
        }
        let salt = saltBytes.map { String(format: "%02x", $0) }.joined()
        let digest = sha256Hex("\(salt):\(pin)")
        return "\(salt):\(digest)"
    }

    static func verify(pin: String, stored: String) -> Bool {
        guard isValidPin(pin) else { return false }
        let parts = stored.split(separator: ":", maxSplits: 1)
        guard parts.count == 2, parts[0].count == 16, parts[1].count == 64 else {
            return false
        }
        let salt = String(parts[0])
        let expected = String(parts[1])
        let actual = sha256Hex("\(salt):\(pin)")
        var diff: UInt8 = 0
        for (a, b) in zip(actual.utf8, expected.utf8) {
            diff |= a ^ b
        }
        return diff == 0
    }

    private static func sha256Hex(_ input: String) -> String {
        let digest = SHA256.hash(data: Data(input.utf8))
        return digest.map { String(format: "%02x", $0) }.joined()
    }
}
