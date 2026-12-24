import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var store: TrackerStore
    @State private var showServerConfig = false

    var body: some View {
        ZStack {
            HabitingTheme.background.ignoresSafeArea()

            VStack(spacing: 28) {
                Spacer()

                VStack(spacing: 12) {
                    ZStack {
                        Circle()
                            .fill(HabitingTheme.habitTint)
                            .frame(width: 68, height: 68)
                        Image(systemName: "checkmark.circle")
                            .font(.system(size: 32, weight: .semibold))
                            .foregroundStyle(HabitingTheme.primary)
                    }

                    Text("habiting")
                        .font(.system(size: 32, weight: .semibold))
                        .tracking(-0.8)
                        .foregroundStyle(HabitingTheme.foreground)

                    Text("Proportional daily habits and quit tracking, synced across your devices.")
                        .font(.system(size: 15))
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                        .multilineTextAlignment(.center)
                        .frame(maxWidth: 320)
                }

                PaperPanel {
                    VStack(spacing: 16) {
                        Button {
                            Task { await store.signIn() }
                        } label: {
                            HStack(spacing: 10) {
                                if store.isSigningIn {
                                    ProgressView()
                                        .tint(HabitingTheme.onPrimary)
                                } else {
                                    Image(systemName: "person.crop.circle.badge.checkmark")
                                        .font(.system(size: 18, weight: .medium))
                                }
                                Text(store.isSigningIn ? "Signing in..." : "Sign in with Google")
                                    .font(.system(size: 15, weight: .semibold))
                            }
                            .frame(maxWidth: .infinity)
                            .frame(height: 48)
                            .background(HabitingTheme.primary)
                            .foregroundStyle(HabitingTheme.onPrimary)
                            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                        }
                        .buttonStyle(.plain)
                        .disabled(store.isSigningIn)

                        if let error = store.errorMessage {
                            Text(error)
                                .font(.system(size: 13))
                                .foregroundStyle(HabitingTheme.danger)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        HairlineDivider()

                        DisclosureGroup("Server URL", isExpanded: $showServerConfig) {
                            VStack(alignment: .leading, spacing: 8) {
                                TextField("https://...", text: $store.baseURL)
                                    .textFieldStyle(.roundedBorder)
                                    #if os(iOS)
                                    .keyboardType(.URL)
                                    .textInputAutocapitalization(.never)
                                    #endif
                                    .autocorrectionDisabled()

                                Button("Reset to dev server") {
                                    store.baseURL = TrackerStore.defaultBaseURL
                                }
                                .font(.system(size: 12, weight: .medium))
                                .foregroundStyle(HabitingTheme.primary)
                                .buttonStyle(.plain)
                            }
                            .padding(.top, 8)
                        }
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(HabitingTheme.foregroundMuted)
                    }
                    .padding(20)
                }
                .frame(maxWidth: 400)

                Spacer()
            }
            .padding(24)
        }
    }
}
