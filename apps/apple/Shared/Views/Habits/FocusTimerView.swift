import SwiftUI
import Combine
#if os(macOS)
import AppKit
#endif

struct FocusTimerView: View {
    let habitName: String
    let targetSeconds: Int
    let initialSeconds: Int
    let config: TimerConfig
    let onSave: (Int) async -> Void
    let onClose: () -> Void

    @Environment(\.scenePhase) private var scenePhase
    @State private var display: TimerDisplay
    @State private var elapsedSeconds: Int
    @State private var isRunning: Bool = true
    @State private var pausedByUnfocus: Bool = false
    @State private var saving: Bool = false
    @State private var currentTime: Date = Date()

    // Hold-to-exit state for Focus Lock hard mode
    @State private var isHolding: Bool = false
    @State private var holdProgress: Double = 0
    @State private var holdStart: Date?

    private let tickTimer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()
    private let holdTimer = Timer.publish(every: 0.05, on: .main, in: .common).autoconnect()

    init(
        habitName: String,
        targetSeconds: Int,
        initialSeconds: Int,
        config: TimerConfig,
        onSave: @escaping (Int) async -> Void,
        onClose: @escaping () -> Void
    ) {
        self.habitName = habitName
        self.targetSeconds = max(60, targetSeconds)
        self.initialSeconds = max(0, initialSeconds)
        self.config = config
        self.onSave = onSave
        self.onClose = onClose
        _display = State(initialValue: config.display)
        _elapsedSeconds = State(initialValue: max(0, initialSeconds))
    }

    private var goalReached: Bool {
        elapsedSeconds >= targetSeconds
    }

    private var isLocked: Bool {
        config.focusLock && (!goalReached || config.keepLockPastGoal)
    }

    private var ringProgress: Double {
        min(1.0, Double(elapsedSeconds) / Double(max(1, targetSeconds)))
    }

    private var primaryReadout: String {
        switch display {
        case .countdown:
            if elapsedSeconds < targetSeconds {
                return LocalDate.formatDuration(targetSeconds - elapsedSeconds)
            }
            return "+\(LocalDate.formatDuration(elapsedSeconds - targetSeconds))"
        case .stopwatch:
            return LocalDate.formatDuration(elapsedSeconds)
        case .clock:
            let formatter = DateFormatter()
            formatter.timeStyle = .short
            return formatter.string(from: currentTime)
        }
    }

    private var subReadout: String {
        switch display {
        case .countdown:
            return goalReached
                ? "Extra time · goal \(LocalDate.formatDuration(targetSeconds))"
                : "Goal \(LocalDate.formatDuration(targetSeconds))"
        case .stopwatch:
            return "Goal \(LocalDate.formatDuration(targetSeconds))"
        case .clock:
            let remaining = max(0, targetSeconds - elapsedSeconds)
            return goalReached
                ? "Goal reached · \(LocalDate.formatDuration(elapsedSeconds))"
                : "\(LocalDate.formatDuration(remaining)) left of \(LocalDate.formatDuration(targetSeconds))"
        }
    }

    var body: some View {
        ZStack {
            Color(red: 0.05, green: 0.06, blue: 0.07)
                .ignoresSafeArea()

            VStack(spacing: 28) {
                HStack {
                    Text(habitName)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(Color.white.opacity(0.9))

                    Spacer()

                    Picker("Display mode", selection: $display) {
                        ForEach(TimerDisplay.allCases, id: \.self) { mode in
                            Text(mode.label).tag(mode)
                        }
                    }
                    .pickerStyle(.segmented)
                    .frame(maxWidth: 260)
                    .colorScheme(.dark)
                }
                .padding(.horizontal, 28)
                .padding(.top, 24)

                Spacer()

                ZStack {
                    Circle()
                        .stroke(Color.white.opacity(0.14), lineWidth: 10)
                        .frame(width: 280, height: 280)

                    Circle()
                        .trim(from: 0, to: ringProgress)
                        .stroke(
                            Color(red: 0.655, green: 0.788, blue: 0.341),
                            style: StrokeStyle(lineWidth: 10, lineCap: .round)
                        )
                        .frame(width: 280, height: 280)
                        .rotationEffect(.degrees(-90))
                        .animation(.linear(duration: 0.25), value: ringProgress)

                    VStack(spacing: 8) {
                        if goalReached {
                            Label("Goal reached", systemImage: "checkmark.circle.fill")
                                .font(.system(size: 13, weight: .semibold))
                                .foregroundStyle(Color(red: 0.655, green: 0.788, blue: 0.341))
                        }

                        Text(primaryReadout)
                            .font(.system(size: 52, weight: .medium))
                            .monospacedDigit()
                            .foregroundStyle(Color.white)

                        Text(subReadout)
                            .font(.system(size: 13))
                            .monospacedDigit()
                            .foregroundStyle(Color.white.opacity(0.62))
                    }
                }

                if isLocked {
                    Label(
                        config.pauseOnHidden
                            ? "Focus lock active · pauses when unfocused"
                            : "Focus lock active · keeps counting in background",
                        systemImage: "lock.fill"
                    )
                    .font(.system(size: 13))
                    .foregroundStyle(Color.white.opacity(0.6))
                } else if pausedByUnfocus {
                    Text("Paused while you left the app")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.white.opacity(0.65))
                } else if !isRunning {
                    Text("Paused")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.white.opacity(0.6))
                }

                Spacer()

                Group {
                    if isLocked {
                        holdToExitControl
                    } else {
                        HStack(spacing: 14) {
                            if !goalReached {
                                Button {
                                    isRunning.toggle()
                                } label: {
                                    Label(isRunning ? "Pause" : "Resume", systemImage: isRunning ? "pause.fill" : "play.fill")
                                        .font(.system(size: 15, weight: .medium))
                                        .padding(.horizontal, 20)
                                        .padding(.vertical, 12)
                                        .background(Color.white.opacity(0.14))
                                        .foregroundStyle(Color.white)
                                        .clipShape(Capsule())
                                }
                                .buttonStyle(.plain)
                                .disabled(saving)
                            }

                            Button {
                                Task { await finish() }
                            } label: {
                                Label(saving ? "Saving..." : "Done", systemImage: "checkmark")
                                    .font(.system(size: 15, weight: .semibold))
                                    .padding(.horizontal, 24)
                                    .padding(.vertical, 12)
                                    .background(Color(red: 0.655, green: 0.788, blue: 0.341))
                                    .foregroundStyle(Color(red: 0.102, green: 0.165, blue: 0.067))
                                    .clipShape(Capsule())
                            }
                            .buttonStyle(.plain)
                            .disabled(saving)
                        }
                    }
                }
                .padding(.bottom, 36)
            }
        }
        .onReceive(tickTimer) { now in
            currentTime = now
            if isRunning && !saving {
                elapsedSeconds += 1
            }
        }
        .onReceive(holdTimer) { now in
            guard isHolding, let start = holdStart, !saving else { return }
            let duration = Double(max(3, min(60, config.holdToExitSeconds)))
            let progress = min(1.0, now.timeIntervalSince(start) / duration)
            holdProgress = progress
            if progress >= 1.0 {
                isHolding = false
                holdStart = nil
                Task { await finish() }
            }
        }
        .onChange(of: scenePhase) { _, phase in
            #if !os(macOS)
            if config.pauseOnHidden {
                if phase != .active && isRunning {
                    isRunning = false
                    pausedByUnfocus = true
                } else if phase == .active && pausedByUnfocus {
                    pausedByUnfocus = false
                    isRunning = true
                }
            }
            #endif
        }
        #if os(macOS)
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didResignActiveNotification)) { _ in
            if config.pauseOnHidden && isRunning {
                isRunning = false
                pausedByUnfocus = true
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            if config.pauseOnHidden && pausedByUnfocus {
                pausedByUnfocus = false
                isRunning = true
            }
        }
        #endif
    }

    private var holdToExitControl: some View {
        let holdSecs = max(3, min(60, config.holdToExitSeconds))
        let remaining = max(1, Int(ceil(Double(holdSecs) * (1.0 - holdProgress))))
        return HStack(spacing: 12) {
            ZStack {
                Circle()
                    .stroke(Color.white.opacity(0.2), lineWidth: 3)
                    .frame(width: 28, height: 28)
                Circle()
                    .trim(from: 0, to: holdProgress)
                    .stroke(Color(red: 0.655, green: 0.788, blue: 0.341), style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .frame(width: 28, height: 28)
                    .rotationEffect(.degrees(-90))
            }
            Text(isHolding ? "Keep holding (\(remaining)s)..." : "Hold \(holdSecs)s to exit")
                .font(.system(size: 14, weight: .medium))
                .monospacedDigit()
                .foregroundStyle(Color.white)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .background(Color.white.opacity(isHolding ? 0.18 : 0.10))
        .overlay(Capsule().stroke(Color.white.opacity(0.22), lineWidth: 1))
        .clipShape(Capsule())
        .contentShape(Capsule())
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { _ in
                    if !isHolding && !saving {
                        isHolding = true
                        holdStart = Date()
                    }
                }
                .onEnded { _ in
                    isHolding = false
                    holdStart = nil
                    holdProgress = 0
                }
        )
        .accessibilityLabel("Hold \(holdSecs) seconds to exit")
    }

    private func finish() async {
        guard !saving else { return }
        saving = true
        isRunning = false
        await onSave(min(targetSeconds, elapsedSeconds))
        onClose()
    }
}
