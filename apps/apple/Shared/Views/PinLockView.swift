import SwiftUI

struct PinLockView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var digits = ""
    @State private var error: String?
    @State private var shakeOffset: CGFloat = 0

    private let rows = [
        ["1", "2", "3"],
        ["4", "5", "6"],
        ["7", "8", "9"],
    ]

    var body: some View {
        ZStack {
            HabitingTheme.background.ignoresSafeArea()

            PaperPanel {
                VStack(spacing: 20) {
                    Image(systemName: "lock")
                        .font(.system(size: 26, weight: .medium))
                        .foregroundStyle(HabitingTheme.primary)
                        .frame(width: 48, height: 48)
                        .background(HabitingTheme.surfaceMuted)
                        .clipShape(Circle())

                    Text("Enter PIN")
                        .font(.system(size: 22, weight: .semibold))
                        .foregroundStyle(HabitingTheme.foreground)

                    Text("Enter your 4-digit app PIN to unlock habits.")
                        .font(.system(size: 13))
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                        .multilineTextAlignment(.center)

                    HStack(spacing: 16) {
                        ForEach(0..<4, id: \.self) { idx in
                            Circle()
                                .fill(digits.count > idx ? (error != nil ? HabitingTheme.danger : HabitingTheme.foreground) : Color.clear)
                                .overlay(
                                    Circle()
                                        .stroke(error != nil ? HabitingTheme.danger : HabitingTheme.foreground, lineWidth: 1.5)
                                )
                                .frame(width: 14, height: 14)
                        }
                    }
                    .padding(.vertical, 6)
                    .offset(x: shakeOffset)

                    if let error {
                        Text(error)
                            .font(.system(size: 13, weight: .medium))
                            .foregroundStyle(HabitingTheme.danger)
                    }

                    VStack(spacing: 10) {
                        ForEach(rows, id: \.self) { row in
                            HStack(spacing: 16) {
                                ForEach(row, id: \.self) { digit in
                                    keypadButton(digit)
                                }
                            }
                        }
                        HStack(spacing: 16) {
                            Color.clear.frame(width: 56, height: 56)
                            keypadButton("0")
                            Button {
                                if !digits.isEmpty { digits.removeLast() }
                                error = nil
                            } label: {
                                Image(systemName: "delete.left")
                                    .font(.system(size: 20))
                                    .foregroundStyle(HabitingTheme.foreground)
                                    .frame(width: 56, height: 56)
                            }
                            .buttonStyle(.plain)
                            .disabled(digits.isEmpty)
                            .opacity(digits.isEmpty ? 0.4 : 1)
                            .accessibilityLabel("Delete last digit")
                        }
                    }

                    Button("Sign out") {
                        store.signOut()
                    }
                    .buttonStyle(.plain)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(HabitingTheme.foregroundMuted)
                }
                .padding(28)
            }
            .frame(maxWidth: 360)
            .padding(24)
        }
    }

    private func keypadButton(_ digit: String) -> some View {
        Button {
            appendDigit(digit)
        } label: {
            Text(digit)
                .font(.system(size: 24, weight: .regular))
                .monospacedDigit()
                .frame(width: 56, height: 56)
                .background(HabitingTheme.surfaceMuted)
                .foregroundStyle(HabitingTheme.foreground)
                .clipShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(digit)
    }

    private func appendDigit(_ digit: String) {
        guard digits.count < 4 else { return }
        error = nil
        digits.append(digit)
        if digits.count == 4 {
            let candidate = digits
            digits = ""
            if store.verifyPin(candidate) {
                error = nil
            } else {
                error = "Incorrect PIN. Try again."
                triggerShake()
            }
        }
    }

    private func triggerShake() {
        withAnimation(.easeOut(duration: 0.06)) { shakeOffset = -8 }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) {
            withAnimation(.easeOut(duration: 0.06)) { shakeOffset = 8 }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.12) {
            withAnimation(.easeOut(duration: 0.06)) { shakeOffset = -6 }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.18) {
            withAnimation(.easeOut(duration: 0.06)) { shakeOffset = 0 }
        }
    }
}
