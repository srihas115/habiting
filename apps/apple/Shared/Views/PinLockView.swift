import SwiftUI

struct PinLockView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var pin = ""
    @State private var error: String?

    var body: some View {
        ZStack {
            HabitingTheme.background.ignoresSafeArea()

            PaperPanel {
                VStack(spacing: 20) {
                    Image(systemName: "lock")
                        .font(.system(size: 28, weight: .medium))
                        .foregroundStyle(HabitingTheme.primary)

                    Text("Enter 4-digit PIN")
                        .font(.system(size: 20, weight: .semibold))
                        .foregroundStyle(HabitingTheme.foreground)

                    SecureField("••••", text: $pin)
                        #if os(iOS)
                        .keyboardType(.numberPad)
                        #endif
                        .multilineTextAlignment(.center)
                        .font(.system(size: 24, weight: .semibold))
                        .monospacedDigit()
                        .frame(width: 140, height: 48)
                        .background(HabitingTheme.surfaceMuted)
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                        .onChange(of: pin) { _, newValue in
                            let filtered = String(newValue.filter(\.isNumber).prefix(4))
                            if filtered != newValue { pin = filtered }
                            if filtered.count == 4 {
                                attemptUnlock(filtered)
                            }
                        }
                        .onSubmit {
                            attemptUnlock(pin)
                        }

                    if let error {
                        Text(error)
                            .font(.system(size: 13))
                            .foregroundStyle(HabitingTheme.danger)
                    }

                    HStack(spacing: 16) {
                        Button("Unlock") {
                            attemptUnlock(pin)
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(HabitingTheme.primary)
                        .disabled(pin.count != 4)

                        Button("Sign out") {
                            store.signOut()
                        }
                        .buttonStyle(.plain)
                        .font(.system(size: 14, weight: .medium))
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                    }
                }
                .padding(28)
            }
            .frame(maxWidth: 340)
            .padding(24)
        }
    }

    private func attemptUnlock(_ candidate: String) {
        if store.verifyPin(candidate) {
            error = nil
            pin = ""
        } else {
            error = "Incorrect PIN. Try again."
            pin = ""
        }
    }
}
