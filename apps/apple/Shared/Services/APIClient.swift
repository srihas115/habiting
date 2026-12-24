import Foundation

enum APIError: LocalizedError {
    case invalidURL
    case unauthorized
    case serverError(Int, String)
    case decodingError(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Invalid server URL."
        case .unauthorized:
            return "Your session expired. Sign in again to sync."
        case .serverError(_, let message):
            return message
        case .decodingError(let message):
            return "Failed to decode server response: \(message)"
        }
    }
}

final class APIClient: Sendable {
    private let session: URLSession

    init(session: URLSession = .shared) {
        self.session = session
    }

    private func endpointURL(baseURL: String) throws -> URL {
        let trimmed = baseURL
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: "\(trimmed)/api/mobile/tracker") else {
            throw APIError.invalidURL
        }
        return url
    }

    func fetchTracker(baseURL: String, token: String) async throws -> CloudDocument {
        let url = try endpointURL(baseURL: baseURL)
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.timeoutInterval = 30

        let (data, response) = try await session.data(for: request)
        return try decodeResponse(data: data, response: response)
    }

    func mutateTracker(baseURL: String, token: String, mutation: CloudMutation) async throws -> CloudDocument {
        let url = try endpointURL(baseURL: baseURL)
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.timeoutInterval = 30
        request.httpBody = try JSONEncoder().encode(mutation)

        let (data, response) = try await session.data(for: request)
        return try decodeResponse(data: data, response: response)
    }

    private func decodeResponse(data: Data, response: URLResponse) throws -> CloudDocument {
        guard let http = response as? HTTPURLResponse else {
            throw APIError.serverError(0, "Unexpected network response.")
        }
        if http.statusCode == 401 {
            throw APIError.unauthorized
        }
        if !(200...299).contains(http.statusCode) {
            if let err = try? JSONDecoder().decode(APIErrorResponse.self, from: data) {
                throw APIError.serverError(http.statusCode, err.error)
            }
            throw APIError.serverError(http.statusCode, "Server returned status \(http.statusCode).")
        }
        do {
            return try JSONDecoder().decode(CloudDocument.self, from: data)
        } catch {
            throw APIError.decodingError(error.localizedDescription)
        }
    }
}
