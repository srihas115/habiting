import SwiftUI

#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

// MARK: - Appearance Preference

enum AppAppearance: String, CaseIterable, Identifiable, Sendable {
    case system
    case light
    case dark

    var id: String { rawValue }

    var label: String {
        switch self {
        case .system: return "System"
        case .light: return "Light"
        case .dark: return "Dark"
        }
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .light: return .light
        case .dark: return .dark
        }
    }
}

// MARK: - Calm Paper List Design Tokens (matches DESIGN.md)

enum HabitingTheme {
    static func adaptive(light: UInt32, dark: UInt32) -> Color {
        #if os(iOS)
        return Color(UIColor { traits in
            traits.userInterfaceStyle == .dark ? UIColor(hex: dark) : UIColor(hex: light)
        })
        #elseif os(macOS)
        return Color(NSColor(name: nil) { appearance in
            let isDark = appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
            return isDark ? NSColor(hex: dark) : NSColor(hex: light)
        })
        #endif
    }

    static let background      = adaptive(light: 0xF7F8FA, dark: 0x101113)
    static let surface         = adaptive(light: 0xFFFFFF, dark: 0x191B1F)
    static let surfaceMuted    = adaptive(light: 0xEEF0F3, dark: 0x23262C)
    static let foreground      = adaptive(light: 0x191B22, dark: 0xF2F3F5)
    static let foregroundMuted = adaptive(light: 0x606774, dark: 0xA8AFBC)
    static let border          = adaptive(light: 0xDEE2E8, dark: 0x343840)
    static let borderStrong    = adaptive(light: 0x88909D, dark: 0x686F7D)

    static let primary         = adaptive(light: 0x16734B, dark: 0x63D6A0)
    static let primaryHover    = adaptive(light: 0x115D3C, dark: 0x87E3B7)
    static let onPrimary       = adaptive(light: 0xFFFFFF, dark: 0x10271C)

    static let habitProgress   = adaptive(light: 0x16734B, dark: 0x63D6A0)
    static let habitTint       = adaptive(light: 0xEAF3EE, dark: 0x1D3027)

    static let quitProgress    = adaptive(light: 0x7153B7, dark: 0xB39AE9)
    static let onQuit          = adaptive(light: 0xFFFFFF, dark: 0x1B122E)
    static let quitTint        = adaptive(light: 0xF0ECF8, dark: 0x2B253A)

    static let warning         = adaptive(light: 0x8A5900, dark: 0xE8BA67)
    static let warningTint     = adaptive(light: 0xFAF3E4, dark: 0x332712)

    static let danger          = adaptive(light: 0xB43246, dark: 0xF292A2)
    static let onDanger        = adaptive(light: 0xFFFFFF, dark: 0x2C0D14)
    static let dangerTint      = adaptive(light: 0xFBECEE, dark: 0x381D23)
}

#if os(iOS)
private extension UIColor {
    convenience init(hex: UInt32) {
        let r = CGFloat((hex >> 16) & 0xFF) / 255.0
        let g = CGFloat((hex >> 8) & 0xFF) / 255.0
        let b = CGFloat(hex & 0xFF) / 255.0
        self.init(red: r, green: g, blue: b, alpha: 1.0)
    }
}
#elseif os(macOS)
private extension NSColor {
    convenience init(hex: UInt32) {
        let r = CGFloat((hex >> 16) & 0xFF) / 255.0
        let g = CGFloat((hex >> 8) & 0xFF) / 255.0
        let b = CGFloat(hex & 0xFF) / 255.0
        self.init(srgbRed: r, green: g, blue: b, alpha: 1.0)
    }
}
#endif

// MARK: - Reusable View Helpers

struct HairlineDivider: View {
    var body: some View {
        Rectangle()
            .fill(HabitingTheme.border)
            .frame(height: 1)
    }
}

struct EyebrowLabel: View {
    let text: String

    init(_ text: String) {
        self.text = text
    }

    var body: some View {
        Text(text.uppercased())
            .font(.system(size: 11, weight: .semibold))
            .tracking(1.3)
            .foregroundStyle(HabitingTheme.foregroundMuted)
    }
}

struct PaperPanel<Content: View>: View {
    @ViewBuilder let content: () -> Content

    var body: some View {
        content()
            .background(HabitingTheme.surface)
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .stroke(HabitingTheme.border, lineWidth: 1)
            )
    }
}
