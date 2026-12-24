import AuthenticationServices
import Foundation

#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

struct AuthSessionResult: Sendable {
    let token: String
    let email: String
}

enum AuthError: LocalizedError {
    case invalidURL
    case missingCredentials
    case cancelled
    case sessionFailed(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "The server URL is invalid."
        case .missingCredentials:
            return "Sign-in completed without a token or email."
        case .cancelled:
            return "Sign-in was cancelled."
        case .sessionFailed(let message):
            return message
        }
    }
}

@MainActor
final class AuthService: NSObject, ASWebAuthenticationPresentationContextProviding {
    private var activeSession: ASWebAuthenticationSession?

    func signIn(baseURL: String) async throws -> AuthSessionResult {
        let trimmed = baseURL.trimmingCharacters(in: .whitespacesAndNewlines).trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: "\(trimmed)/api/mobile/auth") else {
            throw AuthError.invalidURL
        }

        return try await withCheckedThrowingContinuation { continuation in
            let session = ASWebAuthenticationSession(
                url: url,
                callbackURLScheme: "habiting"
            ) { [weak self] callbackURL, error in
                self?.activeSession = nil
                if let error = error as? ASWebAuthenticationSessionError,
                   error.code == .canceledLogin {
                    continuation.resume(throwing: AuthError.cancelled)
                    return
                }
                if let error {
                    continuation.resume(throwing: AuthError.sessionFailed(error.localizedDescription))
                    return
                }
                guard let callbackURL,
                      let result = Self.parseCallbackURL(callbackURL) else {
                    continuation.resume(throwing: AuthError.missingCredentials)
                    return
                }
                continuation.resume(returning: result)
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = false
            self.activeSession = session
            if !session.start() {
                self.activeSession = nil
                continuation.resume(throwing: AuthError.sessionFailed("Unable to start authentication session."))
            }
        }
    }

    static func parseCallbackURL(_ url: URL) -> AuthSessionResult? {
        guard url.scheme?.lowercased() == "habiting",
              let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              let items = components.queryItems else {
            return nil
        }
        let token = items.first(where: { $0.name == "token" })?.value ?? ""
        let email = items.first(where: { $0.name == "email" })?.value ?? ""
        guard !token.isEmpty else { return nil }
        return AuthSessionResult(token: token, email: email)
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        #if os(iOS)
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.flatMap(\.windows).first(where: \.isKeyWindow) ?? ASPresentationAnchor()
        #elseif os(macOS)
        return NSApplication.shared.keyWindow ?? NSApplication.shared.windows.first ?? ASPresentationAnchor()
        #endif
    }
}
