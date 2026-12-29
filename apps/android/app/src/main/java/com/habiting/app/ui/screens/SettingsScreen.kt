package com.habiting.app.ui.screens

import android.Manifest
import android.content.Intent
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.data.auth.AppearanceMode
import com.habiting.app.data.notifications.NotificationScheduler
import com.habiting.app.domain.PinHasher
import com.habiting.app.ui.HabitingUiState
import com.habiting.app.ui.theme.LocalHabitingColors
import java.time.ZoneId

@Composable
fun SettingsScreen(
    state: HabitingUiState,
    appearance: AppearanceMode,
    onAppearanceChange: (AppearanceMode) -> Unit,
    onTimezoneChange: (String) -> Unit,
    onMoveCompletedChange: (Boolean) -> Unit,
    onNotificationsChange: (Boolean) -> Unit,
    onSetPin: (String) -> Unit,
    onClearPin: () -> Unit,
    onFormatExportJson: () -> String?,
    onSignOut: () -> Unit,
) {
    val colors = LocalHabitingColors.current
    val context = LocalContext.current
    val data = state.data
    val hasPin = data?.preferences?.pinHash != null
    val moveCompleted = data?.preferences?.moveCompletedToBottom ?: false
    val notificationsEnabled = data?.preferences?.notificationsEnabled ?: false
    var hasNotificationPermission by remember {
        mutableStateOf(NotificationScheduler.hasNotificationPermission(context))
    }
    val scheduledReminderCount = remember(data, state.today) {
        NotificationScheduler.scheduledCount(data, state.today)
    }
    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        hasNotificationPermission = granted
        if (granted) onNotificationsChange(true)
    }

    var showTimezoneDialog by remember { mutableStateOf(false) }
    var showPinDialog by remember { mutableStateOf(false) }

    val exportLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json"),
    ) { uri ->
        if (uri != null) {
            val payload = onFormatExportJson() ?: return@rememberLauncherForActivityResult
            context.contentResolver.openOutputStream(uri)?.use { stream ->
                stream.write(payload.toByteArray(Charsets.UTF_8))
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(
            text = "Settings",
            fontSize = 28.sp,
            fontWeight = FontWeight.SemiBold,
            color = colors.foreground,
        )

        // Account section
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            color = colors.surface,
            border = BorderStroke(1.dp, colors.border),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = "ACCOUNT",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 1.2.sp,
                    color = colors.foregroundMuted,
                )
                Text(
                    text = state.session?.email ?: "Signed in with Google",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Medium,
                    color = colors.foreground,
                )
                OutlinedButton(
                    onClick = onSignOut,
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, colors.borderStrong),
                    modifier = Modifier.height(44.dp),
                ) {
                    Text("Sign out", color = colors.danger)
                }
            }
        }

        // Preferences section
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            color = colors.surface,
            border = BorderStroke(1.dp, colors.border),
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "PREFERENCES",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 1.2.sp,
                    color = colors.foregroundMuted,
                )

                // Appearance
                Column(
                    modifier = Modifier.padding(vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = "Appearance",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Medium,
                        color = colors.foreground,
                    )
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        AppearanceMode.entries.forEachIndexed { index, mode ->
                            SegmentedButton(
                                selected = appearance == mode,
                                onClick = { onAppearanceChange(mode) },
                                shape = SegmentedButtonDefaults.itemShape(
                                    index = index,
                                    count = AppearanceMode.entries.size,
                                ),
                            ) {
                                Text(mode.label, fontSize = 13.sp)
                            }
                        }
                    }
                }

                HorizontalDivider(color = colors.border, thickness = 1.dp)

                // Timezone
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { showTimezoneDialog = true }
                        .padding(vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Timezone",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Medium,
                            color = colors.foreground,
                        )
                        Text(
                            text = state.timeZone,
                            fontSize = 13.sp,
                            color = colors.foregroundMuted,
                        )
                    }
                    Text(
                        text = "Change",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Medium,
                        color = colors.primary,
                    )
                }

                HorizontalDivider(color = colors.border, thickness = 1.dp)

                // Move completed habits to bottom
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                        Text(
                            text = "Move completed habits to bottom",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Medium,
                            color = colors.foreground,
                        )
                        Text(
                            text = "Keep remaining habits at the top of your list.",
                            fontSize = 13.sp,
                            color = colors.foregroundMuted,
                        )
                    }
                    Switch(
                        checked = moveCompleted,
                        onCheckedChange = onMoveCompletedChange,
                    )
                }

                HorizontalDivider(color = colors.border, thickness = 1.dp)

                // Notifications
                Column(
                    modifier = Modifier.padding(vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                            Text(
                                text = "Habit reminders",
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Medium,
                                color = colors.foreground,
                            )
                            Text(
                                text = if (scheduledReminderCount == 0) {
                                    "No reminder times set yet."
                                } else {
                                    "$scheduledReminderCount scheduled in ${state.timeZone}."
                                },
                                fontSize = 13.sp,
                                color = colors.foregroundMuted,
                            )
                        }
                        Switch(
                            checked = notificationsEnabled && hasNotificationPermission,
                            onCheckedChange = { next ->
                                if (next && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !hasNotificationPermission) {
                                    permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    onNotificationsChange(next)
                                }
                            },
                        )
                    }
                    if (hasNotificationPermission) {
                        TextButton(
                            onClick = { NotificationScheduler.sendTestNotification(context) },
                        ) {
                            Text("Send test notification", color = colors.primary)
                        }
                    }
                }

                HorizontalDivider(color = colors.border, thickness = 1.dp)

                // 4-digit PIN lock
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "4-digit PIN lock",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Medium,
                            color = colors.foreground,
                        )
                        Text(
                            text = if (hasPin) "Enabled" else "Off",
                            fontSize = 13.sp,
                            color = colors.foregroundMuted,
                        )
                    }
                    if (hasPin) {
                        TextButton(onClick = onClearPin) {
                            Text("Remove", color = colors.danger)
                        }
                    } else {
                        TextButton(onClick = { showPinDialog = true }) {
                            Text("Set PIN", color = colors.primary)
                        }
                    }
                }
            }
        }

        // Data export
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            color = colors.surface,
            border = BorderStroke(1.dp, colors.border),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = "BACKUP",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 1.2.sp,
                    color = colors.foregroundMuted,
                )
                Text(
                    text = "Export your habits, progress history, and quits as a habiting JSON backup.",
                    fontSize = 13.sp,
                    color = colors.foregroundMuted,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = {
                            exportLauncher.launch("habiting-backup-${state.today}.json")
                        },
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, colors.borderStrong),
                        modifier = Modifier.height(44.dp),
                    ) {
                        Text("Save JSON", color = colors.foreground)
                    }
                    OutlinedButton(
                        onClick = {
                            val payload = onFormatExportJson() ?: return@OutlinedButton
                            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                                type = "application/json"
                                putExtra(Intent.EXTRA_SUBJECT, "habiting backup ${state.today}")
                                putExtra(Intent.EXTRA_TEXT, payload)
                            }
                            context.startActivity(Intent.createChooser(shareIntent, "Export habiting JSON"))
                        },
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, colors.borderStrong),
                        modifier = Modifier.height(44.dp),
                    ) {
                        Text("Share JSON", color = colors.foreground)
                    }
                }
            }
        }
    }

    if (showTimezoneDialog) {
        TimezonePickerDialog(
            currentTimezone = state.timeZone,
            onDismiss = { showTimezoneDialog = false },
            onSelect = { tz ->
                showTimezoneDialog = false
                onTimezoneChange(tz)
            },
        )
    }

    if (showPinDialog) {
        SetPinDialog(
            onDismiss = { showPinDialog = false },
            onConfirm = { pin ->
                showPinDialog = false
                onSetPin(pin)
            },
        )
    }
}

@Composable
private fun TimezonePickerDialog(
    currentTimezone: String,
    onDismiss: () -> Unit,
    onSelect: (String) -> Unit,
) {
    val colors = LocalHabitingColors.current
    var query by remember { mutableStateOf("") }
    val allZones = remember { ZoneId.getAvailableZoneIds().sorted() }
    val filtered = remember(query, allZones) {
        if (query.isBlank()) allZones else allZones.filter { it.contains(query, ignoreCase = true) }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Select timezone", fontWeight = FontWeight.SemiBold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = { Text("Search timezone") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                LazyColumn(modifier = Modifier.height(280.dp)) {
                    items(filtered) { tz ->
                        val selected = tz == currentTimezone
                        Text(
                            text = tz,
                            fontSize = 14.sp,
                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                            color = if (selected) colors.primary else colors.foreground,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onSelect(tz) }
                                .padding(vertical = 10.dp, horizontal = 4.dp),
                        )
                        HorizontalDivider(color = colors.border, thickness = 1.dp)
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) {
                Text("Close")
            }
        },
    )
}

@Composable
private fun SetPinDialog(
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit,
) {
    val colors = LocalHabitingColors.current
    var pin by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Set 4-digit PIN", fontWeight = FontWeight.SemiBold) },
        text = {
            OutlinedTextField(
                value = pin,
                onValueChange = { next ->
                    if (next.length <= 4 && next.all { it.isDigit() }) {
                        pin = next
                    }
                },
                label = { Text("4-digit PIN") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                modifier = Modifier.fillMaxWidth(),
            )
        },
        confirmButton = {
            Button(
                onClick = { onConfirm(pin) },
                enabled = PinHasher.isValidPin(pin),
                colors = ButtonDefaults.buttonColors(
                    containerColor = colors.primary,
                    contentColor = colors.onPrimary,
                ),
            ) {
                Text("Enable")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        },
    )
}
