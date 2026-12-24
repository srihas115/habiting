package com.habiting.app.data.auth

import android.content.Context
import android.content.SharedPreferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.appDataStore by preferencesDataStore(name = "habiting_settings")

enum class AppearanceMode(val key: String, val label: String) {
    SYSTEM("system", "System"),
    LIGHT("light", "Light"),
    DARK("dark", "Dark");

    companion object {
        fun fromKey(key: String?): AppearanceMode =
            entries.firstOrNull { it.key == key } ?: SYSTEM
    }
}

data class AuthSession(
    val token: String,
    val email: String?,
)

class AuthStore(context: Context) {
    private val appContext = context.applicationContext

    private val encryptedPrefs: SharedPreferences by lazy {
        val masterKey = MasterKey.Builder(appContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            appContext,
            "habiting_auth_prefs",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    val appearanceFlow: Flow<AppearanceMode> = appContext.appDataStore.data.map { prefs ->
        AppearanceMode.fromKey(prefs[KEY_APPEARANCE])
    }

    val baseUrlFlow: Flow<String> = appContext.appDataStore.data.map { prefs ->
        prefs[KEY_BASE_URL]?.takeIf { it.isNotBlank() } ?: DEFAULT_BASE_URL
    }

    fun getSession(): AuthSession? {
        val token = encryptedPrefs.getString(KEY_TOKEN, null)?.takeIf { it.isNotBlank() } ?: return null
        val email = encryptedPrefs.getString(KEY_EMAIL, null)
        return AuthSession(token = token, email = email)
    }

    fun saveSession(token: String, email: String?) {
        encryptedPrefs.edit()
            .putString(KEY_TOKEN, token)
            .putString(KEY_EMAIL, email)
            .apply()
    }

    fun clearSession() {
        encryptedPrefs.edit()
            .remove(KEY_TOKEN)
            .remove(KEY_EMAIL)
            .apply()
    }

    suspend fun setAppearance(mode: AppearanceMode) {
        appContext.appDataStore.edit { prefs ->
            prefs[KEY_APPEARANCE] = mode.key
        }
    }

    suspend fun setBaseUrl(url: String) {
        val normalized = url.trim().trimEnd('/').ifBlank { DEFAULT_BASE_URL }
        appContext.appDataStore.edit { prefs ->
            prefs[KEY_BASE_URL] = normalized
        }
    }

    companion object {
        const val DEFAULT_BASE_URL = "https://habiting-git-dev-srihas115-projects.vercel.app"
        private const val KEY_TOKEN = "auth_token"
        private const val KEY_EMAIL = "auth_email"
        private val KEY_APPEARANCE = stringPreferencesKey("appearance_mode")
        private val KEY_BASE_URL = stringPreferencesKey("base_url")
    }
}
