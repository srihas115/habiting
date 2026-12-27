package com.habiting.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.habiting.app.ui.HabitingViewModel
import com.habiting.app.ui.screens.HabitsScreen
import com.habiting.app.ui.screens.PinLockScreen
import com.habiting.app.ui.screens.ProgressScreen
import com.habiting.app.ui.screens.QuitScreen
import com.habiting.app.ui.screens.SettingsScreen
import com.habiting.app.ui.screens.SignInScreen
import com.habiting.app.ui.theme.HabitingTheme
import com.habiting.app.ui.theme.LocalHabitingColors

private enum class HabitingTab(
    val label: String,
    val icon: ImageVector,
) {
    HABITS("Habits", Icons.Outlined.CheckCircle),
    QUIT("Quit", Icons.Outlined.Shield),
    PROGRESS("Progress", Icons.Outlined.BarChart),
    SETTINGS("Settings", Icons.Outlined.Settings),
}

class MainActivity : ComponentActivity() {
    private val viewModel: HabitingViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleAuthIntent(intent)

        setContent {
            val appearance by viewModel.appearance.collectAsStateWithLifecycle()
            val baseUrl by viewModel.baseUrl.collectAsStateWithLifecycle()
            val state by viewModel.uiState.collectAsStateWithLifecycle()

            HabitingTheme(appearance = appearance) {
                HabitingRoot(
                    viewModel = viewModel,
                    baseUrl = baseUrl,
                    appearance = appearance,
                    state = state,
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleAuthIntent(intent)
    }

    private fun handleAuthIntent(intent: Intent?) {
        val data: Uri = intent?.data ?: return
        if (data.scheme == "habiting" && data.host == "auth") {
            val token = data.getQueryParameter("token")?.takeIf { it.isNotBlank() } ?: return
            val email = data.getQueryParameter("email")?.takeIf { it.isNotBlank() }
            viewModel.handleAuthCallback(token = token, email = email)
        }
    }
}

@Composable
private fun HabitingRoot(
    viewModel: HabitingViewModel,
    baseUrl: String,
    appearance: com.habiting.app.data.auth.AppearanceMode,
    state: com.habiting.app.ui.HabitingUiState,
) {
    val colors = LocalHabitingColors.current
    val snackbarHostState = remember { SnackbarHostState() }
    var currentTab by rememberSaveable { mutableStateOf(HabitingTab.HABITS) }

    LaunchedEffect(state.errorMessage, state.statusMessage) {
        val msg = state.errorMessage ?: state.statusMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearMessages()
        }
    }

    if (state.session == null) {
        SignInScreen(
            baseUrl = baseUrl,
            errorMessage = state.errorMessage,
            onBaseUrlChange = viewModel::setBaseUrl,
        )
        return
    }

    if (state.isLoading && state.data == null) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(colors.background),
            contentAlignment = Alignment.Center,
        ) {
            CircularProgressIndicator(color = colors.primary)
        }
        return
    }

    if (state.requiresPinUnlock) {
        PinLockScreen(
            errorMessage = state.pinError,
            onUnlock = viewModel::unlockWithPin,
            onSignOut = viewModel::signOut,
        )
        return
    }

    Scaffold(
        containerColor = colors.background,
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        bottomBar = {
            NavigationBar(
                containerColor = colors.surface,
                tonalElevation = 0.dp,
            ) {
                HabitingTab.entries.forEach { tab ->
                    val selected = currentTab == tab
                    val activeColor = if (tab == HabitingTab.QUIT) colors.quitProgress else colors.primary
                    val activeTint = if (tab == HabitingTab.QUIT) colors.quitTint else colors.habitTint
                    NavigationBarItem(
                        selected = selected,
                        onClick = { currentTab = tab },
                        icon = {
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = tab.label,
                            )
                        },
                        label = { Text(tab.label) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = activeColor,
                            selectedTextColor = activeColor,
                            indicatorColor = activeTint,
                            unselectedIconColor = colors.foregroundMuted,
                            unselectedTextColor = colors.foregroundMuted,
                        ),
                    )
                }
            }
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
        ) {
            when (currentTab) {
                HabitingTab.HABITS -> HabitsScreen(
                    state = state,
                    onShiftDate = viewModel::shiftSelectedDate,
                    onSelectToday = { viewModel.selectDate(state.today) },
                    onRefresh = viewModel::refresh,
                    onDeltaHabit = viewModel::deltaHabit,
                    onAddHabit = viewModel::addHabit,
                    onEditHabit = viewModel::editHabit,
                    onDeleteHabit = { habitId, startsToday ->
                        viewModel.setHabitActive(habitId, active = false, startsToday = startsToday)
                    },
                    onSetSort = viewModel::setHabitSort,
                )

                HabitingTab.QUIT -> QuitScreen(
                    state = state,
                    onRefresh = viewModel::refresh,
                    onAddQuit = viewModel::addQuit,
                    onEditQuit = viewModel::editQuit,
                    onResetQuit = viewModel::resetQuit,
                    onUndoResetQuit = viewModel::undoResetQuit,
                    onCheckinQuit = viewModel::checkinQuit,
                    onDeleteQuit = viewModel::deleteQuit,
                )

                HabitingTab.PROGRESS -> ProgressScreen(state = state)

                HabitingTab.SETTINGS -> SettingsScreen(
                    state = state,
                    appearance = appearance,
                    onAppearanceChange = viewModel::setAppearance,
                    onTimezoneChange = viewModel::setTimezone,
                    onMoveCompletedChange = viewModel::setMoveCompletedToBottom,
                    onNotificationsChange = viewModel::setNotificationsEnabled,
                    onSetPin = viewModel::setPin,
                    onClearPin = viewModel::clearPin,
                    onFormatExportJson = viewModel::formatExportJson,
                    onSignOut = viewModel::signOut,
                )
            }
            HorizontalDivider(
                modifier = Modifier.align(Alignment.BottomCenter),
                color = colors.border,
                thickness = 1.dp,
            )
        }
    }
}
