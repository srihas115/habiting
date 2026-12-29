package com.habiting.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.habiting.app.data.auth.AppearanceMode
import com.habiting.app.data.auth.AuthSession
import com.habiting.app.data.auth.AuthStore
import com.habiting.app.data.notifications.NotificationScheduler
import com.habiting.app.data.model.CloudDocument
import com.habiting.app.data.model.CloudMutation
import com.habiting.app.data.model.DeleteTiming
import com.habiting.app.data.model.HabitInput
import com.habiting.app.data.model.QuitInput
import com.habiting.app.data.model.QuitMode
import com.habiting.app.data.model.SortPreference
import com.habiting.app.data.model.TrackerCommand
import com.habiting.app.data.model.TrackerData
import com.habiting.app.data.network.ApiException
import com.habiting.app.data.network.HabitingApi
import com.habiting.app.domain.Dates
import com.habiting.app.domain.PinHasher
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.ZoneId
import java.util.UUID

data class HabitingUiState(
    val session: AuthSession? = null,
    val document: CloudDocument? = null,
    val selectedDate: String = Dates.todayIn(ZoneId.systemDefault().id),
    val isLoading: Boolean = false,
    val isSyncing: Boolean = false,
    val errorMessage: String? = null,
    val statusMessage: String? = null,
    val pinUnlocked: Boolean = false,
    val pinError: String? = null,
) {
    val data: TrackerData? get() = document?.data
    val timeZone: String get() = data?.timeZone ?: ZoneId.systemDefault().id
    val today: String get() = Dates.todayIn(timeZone)
    val requiresPinUnlock: Boolean get() = data?.preferences?.pinHash != null && !pinUnlocked
}

class HabitingViewModel(application: Application) : AndroidViewModel(application) {
    private val authStore = AuthStore(application)
    private val api = HabitingApi()

    val appearance: StateFlow<AppearanceMode> = authStore.appearanceFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = AppearanceMode.SYSTEM,
    )

    val baseUrl: StateFlow<String> = authStore.baseUrlFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = AuthStore.DEFAULT_BASE_URL,
    )

    private val _uiState = MutableStateFlow(
        HabitingUiState(session = authStore.getSession()),
    )
    val uiState: StateFlow<HabitingUiState> = _uiState.asStateFlow()

    init {
        if (_uiState.value.session != null) {
            refresh()
        }
    }

    fun handleAuthCallback(token: String, email: String?) {
        authStore.saveSession(token, email)
        _uiState.update {
            it.copy(
                session = AuthSession(token = token, email = email),
                errorMessage = null,
                statusMessage = "Signed in",
                pinUnlocked = false,
            )
        }
        refresh()
    }

    fun signOut() {
        authStore.clearSession()
        NotificationScheduler.clearAll(getApplication())
        _uiState.value = HabitingUiState(
            session = null,
            selectedDate = Dates.todayIn(ZoneId.systemDefault().id),
        )
    }

    fun setAppearance(mode: AppearanceMode) {
        viewModelScope.launch {
            authStore.setAppearance(mode)
        }
    }

    fun setBaseUrl(url: String) {
        viewModelScope.launch {
            authStore.setBaseUrl(url)
        }
    }

    fun clearMessages() {
        _uiState.update { it.copy(errorMessage = null, statusMessage = null) }
    }

    fun selectDate(date: String) {
        _uiState.update { it.copy(selectedDate = date) }
    }

    fun shiftSelectedDate(deltaDays: Long) {
        val current = _uiState.value.selectedDate
        val next = Dates.shiftDate(current, deltaDays)
        val today = _uiState.value.today
        if (next <= today) {
            _uiState.update { it.copy(selectedDate = next) }
        }
    }

    fun unlockWithPin(pin: String) {
        val stored = _uiState.value.data?.preferences?.pinHash ?: return
        if (PinHasher.verifyPinHash(pin, stored)) {
            _uiState.update { it.copy(pinUnlocked = true, pinError = null) }
        } else {
            _uiState.update { it.copy(pinError = "Incorrect PIN. Try again.") }
        }
    }

    fun refresh() {
        val session = _uiState.value.session ?: return
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = it.document == null, isSyncing = true, errorMessage = null) }
            try {
                val url = authStore.baseUrlFlow.first()
                var doc = api.fetchTracker(url, session.token)
                if (doc.data == null) {
                    doc = api.mutateTracker(
                        baseUrl = url,
                        token = session.token,
                        mutation = CloudMutation.Initialize(
                            requestId = UUID.randomUUID().toString(),
                            timeZone = ZoneId.systemDefault().id,
                        ),
                    )
                }
                val tz = doc.data?.timeZone ?: ZoneId.systemDefault().id
                val today = Dates.todayIn(tz)
                _uiState.update { state ->
                    val validSelected = if (state.selectedDate > today) today else state.selectedDate
                    state.copy(
                        document = doc,
                        selectedDate = validSelected,
                        isLoading = false,
                        isSyncing = false,
                        pinUnlocked = if (doc.data?.preferences?.pinHash == null) true else state.pinUnlocked,
                    )
                }
                NotificationScheduler.sync(getApplication(), doc.data, today)
            } catch (e: ApiException) {
                if (e.statusCode == 401) {
                    authStore.clearSession()
                    _uiState.value = HabitingUiState(
                        session = null,
                        errorMessage = e.message,
                    )
                } else {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            isSyncing = false,
                            errorMessage = e.message,
                        )
                    }
                }
            }
        }
    }

    private fun sendCommand(
        command: TrackerCommand,
        clearPin: Boolean = false,
        successMessage: String? = null,
    ) {
        val session = _uiState.value.session ?: return
        viewModelScope.launch {
            _uiState.update { it.copy(isSyncing = true, errorMessage = null) }
            try {
                val url = authStore.baseUrlFlow.first()
                val doc = api.mutateTracker(
                    baseUrl = url,
                    token = session.token,
                    mutation = CloudMutation.Command(
                        requestId = UUID.randomUUID().toString(),
                        command = command,
                    ),
                    clearPin = clearPin,
                )
                _uiState.update {
                    it.copy(
                        document = doc,
                        isSyncing = false,
                        statusMessage = successMessage,
                    )
                }
                val tz = doc.data?.timeZone ?: ZoneId.systemDefault().id
                NotificationScheduler.sync(getApplication(), doc.data, Dates.todayIn(tz))
            } catch (e: ApiException) {
                if (e.statusCode == 401) {
                    authStore.clearSession()
                    _uiState.value = HabitingUiState(
                        session = null,
                        errorMessage = e.message,
                    )
                } else {
                    _uiState.update {
                        it.copy(
                            isSyncing = false,
                            errorMessage = e.message,
                        )
                    }
                }
            }
        }
    }

    fun addHabit(input: HabitInput) {
        sendCommand(
            TrackerCommand.Add(
                expectedToday = _uiState.value.today,
                input = input,
            ),
            successMessage = "Habit added",
        )
    }

    fun editHabit(habitId: String, input: HabitInput, startsToday: Boolean = true) {
        sendCommand(
            TrackerCommand.Edit(
                expectedToday = _uiState.value.today,
                habitId = habitId,
                input = input,
                startsToday = startsToday,
            ),
            successMessage = "Habit updated",
        )
    }

    fun deltaHabit(habitId: String, date: String, delta: Int) {
        sendCommand(
            TrackerCommand.Delta(
                expectedToday = _uiState.value.today,
                habitId = habitId,
                date = date,
                delta = delta,
            ),
        )
    }

    fun setHabitActive(habitId: String, active: Boolean, startsToday: Boolean = true) {
        sendCommand(
            TrackerCommand.Active(
                expectedToday = _uiState.value.today,
                habitId = habitId,
                active = active,
                startsToday = startsToday,
            ),
            successMessage = if (active) "Habit restored" else "Habit deleted",
        )
    }

    fun setHabitSort(sort: SortPreference) {
        sendCommand(
            TrackerCommand.Sort(
                expectedToday = _uiState.value.today,
                target = "habits",
                sort = sort,
            ),
        )
    }

    fun setTimezone(timeZone: String) {
        sendCommand(
            TrackerCommand.Timezone(
                expectedToday = _uiState.value.today,
                timeZone = timeZone,
            ),
            successMessage = "Timezone updated",
        )
    }

    fun toggleChecklistItem(habitId: String, date: String, itemId: String, checked: Boolean, expectedVersion: Int) {
        sendCommand(
            TrackerCommand.CheckItem(
                expectedToday = _uiState.value.today,
                habitId = habitId,
                date = date,
                itemId = itemId,
                checked = checked,
                expectedVersion = expectedVersion,
            ),
        )
    }

    fun setNotificationsEnabled(enabled: Boolean) {
        sendCommand(
            TrackerCommand.Preferences(
                expectedToday = _uiState.value.today,
                notificationsEnabled = enabled,
            ),
            successMessage = if (enabled) "Reminders enabled" else "Reminders disabled",
        )
    }

    fun setMoveCompletedToBottom(enabled: Boolean) {
        sendCommand(
            TrackerCommand.Preferences(
                expectedToday = _uiState.value.today,
                moveCompletedToBottom = enabled,
            ),
        )
    }

    fun setDeleteTiming(timing: DeleteTiming) {
        sendCommand(
            TrackerCommand.Preferences(
                expectedToday = _uiState.value.today,
                deleteTiming = timing,
            ),
        )
    }

    fun setPin(pin: String) {
        val hash = PinHasher.createPinHash(pin)
        _uiState.update { it.copy(pinUnlocked = true) }
        sendCommand(
            TrackerCommand.Preferences(
                expectedToday = _uiState.value.today,
                pinHash = hash,
            ),
            successMessage = "PIN lock enabled",
        )
    }

    fun clearPin() {
        _uiState.update { it.copy(pinUnlocked = true) }
        sendCommand(
            TrackerCommand.Preferences(
                expectedToday = _uiState.value.today,
                pinHash = null,
            ),
            clearPin = true,
            successMessage = "PIN lock removed",
        )
    }

    fun addQuit(input: QuitInput, mode: QuitMode, startedAt: String? = null) {
        sendCommand(
            TrackerCommand.QuitAdd(
                expectedToday = _uiState.value.today,
                input = input,
                mode = mode,
                startedAt = startedAt,
            ),
            successMessage = "Quit added",
        )
    }

    fun editQuit(quitId: String, input: QuitInput) {
        sendCommand(
            TrackerCommand.QuitEdit(
                expectedToday = _uiState.value.today,
                quitId = quitId,
                input = input,
            ),
            successMessage = "Quit updated",
        )
    }

    fun resetQuit(quitId: String) {
        sendCommand(
            TrackerCommand.QuitReset(
                expectedToday = _uiState.value.today,
                quitId = quitId,
            ),
            successMessage = "Run restarted",
        )
    }

    fun undoResetQuit(quitId: String, at: String) {
        sendCommand(
            TrackerCommand.QuitUndoReset(
                expectedToday = _uiState.value.today,
                quitId = quitId,
                at = at,
            ),
            successMessage = "Slip undone",
        )
    }

    fun checkinQuit(quitId: String, date: String, checked: Boolean) {
        sendCommand(
            TrackerCommand.QuitCheckin(
                expectedToday = _uiState.value.today,
                quitId = quitId,
                date = date,
                checked = checked,
            ),
        )
    }

    fun deleteQuit(quitId: String) {
        sendCommand(
            TrackerCommand.QuitDelete(
                expectedToday = _uiState.value.today,
                quitId = quitId,
            ),
            successMessage = "Quit deleted",
        )
    }

    fun formatExportJson(): String? {
        val data = _uiState.value.data ?: return null
        return api.formatBackupJson(data)
    }
}
