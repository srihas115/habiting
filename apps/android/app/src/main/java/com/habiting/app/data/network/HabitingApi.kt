package com.habiting.app.data.network

import com.habiting.app.data.model.CloudDocument
import com.habiting.app.data.model.CloudMutation
import com.habiting.app.data.model.TrackerCommand
import com.habiting.app.data.model.TrackerData
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

class ApiException(
    val statusCode: Int,
    override val message: String,
) : Exception(message)

@Serializable
private data class ErrorEnvelope(
    val error: String? = null,
)

class HabitingApi {
    @OptIn(ExperimentalSerializationApi::class)
    val json: Json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        explicitNulls = false
    }

    @OptIn(ExperimentalSerializationApi::class)
    val prettyJson: Json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        explicitNulls = false
        prettyPrint = true
    }

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(25, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    suspend fun fetchTracker(baseUrl: String, token: String): CloudDocument =
        withContext(Dispatchers.IO) {
            val request = Request.Builder()
                .url("${baseUrl.trimEnd('/')}/api/mobile/tracker")
                .header("Authorization", "Bearer $token")
                .header("Accept", "application/json")
                .get()
                .build()

            executeForDocument(request)
        }

    suspend fun mutateTracker(
        baseUrl: String,
        token: String,
        mutation: CloudMutation,
        clearPin: Boolean = false,
    ): CloudDocument = withContext(Dispatchers.IO) {
        val payloadString = if (clearPin && mutation is CloudMutation.Command && mutation.command is TrackerCommand.Preferences) {
            val root = json.encodeToJsonElement(CloudMutation.serializer(), mutation).jsonObject
            val cmdObj = root["command"]?.jsonObject ?: JsonObject(emptyMap())
            val updatedCmd = buildJsonObject {
                cmdObj.forEach { (k, v) -> put(k, v) }
                put("pinHash", JsonNull)
            }
            val updatedRoot = buildJsonObject {
                root.forEach { (k, v) ->
                    if (k == "command") put("command", updatedCmd) else put(k, v)
                }
            }
            json.encodeToString(JsonObject.serializer(), updatedRoot)
        } else {
            json.encodeToString(CloudMutation.serializer(), mutation)
        }

        val request = Request.Builder()
            .url("${baseUrl.trimEnd('/')}/api/mobile/tracker")
            .header("Authorization", "Bearer $token")
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .post(payloadString.toRequestBody(jsonMediaType))
            .build()

        executeForDocument(request)
    }

    fun formatBackupJson(data: TrackerData): String {
        return prettyJson.encodeToString(data) + "\n"
    }

    private fun executeForDocument(request: Request): CloudDocument {
        try {
            client.newCall(request).execute().use { response ->
                val rawBody = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    val errorMsg = runCatching {
                        json.decodeFromString<ErrorEnvelope>(rawBody).error
                    }.getOrNull()?.takeIf { it.isNotBlank() }
                        ?: when (response.code) {
                            401 -> "Session expired. Please sign in again."
                            409 -> "Your habits changed on another device. Refreshing..."
                            503 -> "Cloud storage is temporarily unavailable."
                            else -> "Request failed (${response.code})."
                        }
                    throw ApiException(response.code, errorMsg)
                }
                return json.decodeFromString(CloudDocument.serializer(), rawBody)
            }
        } catch (e: ApiException) {
            throw e
        } catch (e: IOException) {
            throw ApiException(0, "Network error. Check your connection and try again.")
        } catch (e: Exception) {
            throw ApiException(0, e.message ?: "Unexpected error.")
        }
    }
}
