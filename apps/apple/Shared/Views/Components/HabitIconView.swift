import SwiftUI

#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

struct HabitIconView: View {
    let icon: String?
    var fallbackSymbol: String = "circle.dashed"
    var accent: Color = HabitingTheme.foregroundMuted
    var size: CGFloat = 20

    var body: some View {
        if let icon, !icon.isEmpty {
            if icon.hasPrefix("icon:") {
                let name = String(icon.dropFirst(5))
                Image(systemName: Self.sfSymbol(for: name))
                    .font(.system(size: size * 0.85, weight: .medium))
                    .foregroundStyle(accent)
                    .frame(width: size + 8, height: size + 8)
            } else if icon.hasPrefix("data:image/"), let image = Self.decodeDataURL(icon) {
                image
                    .resizable()
                    .scaledToFill()
                    .frame(width: size + 6, height: size + 6)
                    .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
            } else {
                Text(icon)
                    .font(.system(size: size))
                    .frame(width: size + 8, height: size + 8)
            }
        } else {
            Image(systemName: fallbackSymbol)
                .font(.system(size: size * 0.85, weight: .medium))
                .foregroundStyle(HabitingTheme.foregroundMuted)
                .frame(width: size + 8, height: size + 8)
        }
    }

    static let curatedEmojiChoices: [String] = [
        "💧", "🏃", "📚", "🧘", "🥗", "😴", "✍️", "💪",
        "🚶", "☕️", "🧠", "🎯", "🎸", "🧹", "💊", "🌱",
        "☀️", "📵", "🚫", "🛡️", "🍷", "🚬", "🍬", "🛍️",
    ]

    static func sfSymbol(for tablerName: String) -> String {
        switch tablerName {
        case "book", "book-2", "notebook": return "book"
        case "run", "walk": return "figure.walk"
        case "bike": return "bicycle"
        case "swimming": return "figure.pool.swim"
        case "barbell", "stretching", "yoga": return "dumbbell"
        case "droplet", "glass-full", "bottle": return "drop"
        case "cup", "coffee": return "cup.and.saucer"
        case "apple", "carrot", "salad": return "leaf"
        case "bed", "zzz": return "bed.double"
        case "heart", "heartbeat": return "heart"
        case "brain": return "brain.head.profile"
        case "pill", "vaccine": return "pills"
        case "sun": return "sun.max"
        case "moon": return "moon"
        case "flame": return "flame"
        case "music", "headphones": return "music.note"
        case "pencil", "writing": return "pencil"
        case "code", "terminal-2": return "chevron.left.forwardslash.chevron.right"
        case "clock", "alarm", "hourglass": return "clock"
        case "calendar", "calendar-check": return "calendar"
        case "check", "circle-check", "checklist": return "checkmark.circle"
        case "shield": return "shield.checkmark"
        case "star": return "star"
        case "bolt": return "bolt"
        case "trophy", "medal": return "trophy"
        case "target": return "target"
        case "smoking-no": return "nosign"
        case "ban": return "hand.raised.slash"
        case "device-gamepad-2": return "gamecontroller"
        case "device-tv": return "tv"
        case "shopping-cart": return "cart"
        case "device-mobile": return "iphone"
        case "device-mobile-off": return "iphone.slash"
        case "tools-kitchen-2", "chef-hat": return "fork.knife"
        case "pizza", "milkshake", "brand-mcdonalds", "brand-taco-bell": return "takeoutbag.and.cup.and.straw"
        case "messages": return "bubble.left.and.bubble.right"
        case "candy", "candy-off", "cake", "ice-cream": return "birthday.cake"
        case "salt": return "circle.grid.3x3"
        case "brand-instagram": return "camera"
        case "brand-tiktok": return "music.note"
        case "leaf": return "leaf"
        case "glass-off": return "wineglass"
        case "coin", "cash", "pig-money", "wallet": return "dollarsign.circle"
        default: return "circle.grid.2x2"
        }
    }

    private static func decodeDataURL(_ urlString: String) -> Image? {
        guard let commaIndex = urlString.firstIndex(of: ",") else { return nil }
        let base64 = String(urlString[urlString.index(after: commaIndex)...])
        guard let data = Data(base64Encoded: base64) else { return nil }
        #if os(iOS)
        guard let uiImage = UIImage(data: data) else { return nil }
        return Image(uiImage: uiImage)
        #elseif os(macOS)
        guard let nsImage = NSImage(data: data) else { return nil }
        return Image(nsImage: nsImage)
        #endif
    }
}
