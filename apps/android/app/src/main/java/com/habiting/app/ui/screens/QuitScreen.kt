package com.habiting.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.data.model.Quit
import com.habiting.app.data.model.QuitInput
import com.habiting.app.data.model.QuitMode
import com.habiting.app.domain.QuitRules
import com.habiting.app.ui.HabitingUiState
import com.habiting.app.ui.components.HabitIconBadge
import com.habiting.app.ui.components.PRESET_HABIT_ICONS
import com.habiting.app.ui.components.QuitMilestoneRing
import com.habiting.app.ui.theme.LocalHabitingColors
import kotlinx.coroutines.delay
import java.time.Instant

@Composable
fun QuitScreen(
    state: HabitingUiState,
    onRefresh: () -> Unit,
    onAddQuit: (QuitInput, QuitMode) -> Unit,
    onEditQuit: (quitId: String, input: QuitInput) -> Unit,
    onResetQuit: (quitId: String) -> Unit,
    onUndoResetQuit: (quitId: String, at: String) -> Unit,
    onCheckinQuit: (quitId: String, date: String, checked: Boolean) -> Unit,
    onDeleteQuit: (quitId: String) -> Unit,
) {
    val colors = LocalHabitingColors.current
    val today = state.today
    val activeQuits = remember(state.data, today) {
        (state.data?.quits ?: emptyList()).filter { !QuitRules.isQuitDeleted(it) }
    }

    var nowMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(activeQuits.any { it.mode == QuitMode.AUTOMATIC }) {
        while (true) {
            nowMillis = System.currentTimeMillis()
            delay(1000L)
        }
    }

    var showNewDialog by remember { mutableStateOf(false) }
    var editingQuit by remember { mutableStateOf<Quit?>(null) }
    var resettingQuit by remember { mutableStateOf<Quit?>(null) }
    var deletingQuit by remember { mutableStateOf<Quit?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.background),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = "Quit",
                fontSize = 28.sp,
                fontWeight = FontWeight.SemiBold,
                color = colors.foreground,
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onRefresh) {
                    Icon(
                        imageVector = Icons.Outlined.Refresh,
                        contentDescription = "Sync",
                        tint = colors.foregroundMuted,
                    )
                }
                Button(
                    onClick = { showNewDialog = true },
                    shape = RoundedCornerShape(8.dp),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = colors.quitProgress,
                        contentColor = colors.onQuit,
                    ),
                    modifier = Modifier.height(44.dp),
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Add,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("New", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                }
            }
        }

        if (state.isSyncing) {
            LinearProgressIndicator(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(2.dp),
                color = colors.quitProgress,
                trackColor = colors.surfaceMuted,
            )
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (activeQuits.isEmpty()) {
                item {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        color = colors.surface,
                        border = BorderStroke(1.dp, colors.border),
                    ) {
                        Column(
                            modifier = Modifier.padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Text(
                                text = "No quits tracked yet",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Medium,
                                color = colors.foreground,
                            )
                            Text(
                                text = "Track an automatic timer or a daily check-in quit. Best runs and earned milestones stay even after a slip.",
                                fontSize = 14.sp,
                                color = colors.foregroundMuted,
                            )
                        }
                    }
                }
            } else {
                item {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        color = colors.surface,
                        border = BorderStroke(1.dp, colors.border),
                    ) {
                        Column {
                            activeQuits.forEachIndexed { index, quit ->
                                QuitRowItem(
                                    quit = quit,
                                    today = today,
                                    nowMillis = nowMillis,
                                    onCheckinToday = { checked ->
                                        onCheckinQuit(quit.id, today, checked)
                                    },
                                    onRequestReset = { resettingQuit = quit },
                                    onUndoResetToday = { resetAt ->
                                        onUndoResetQuit(quit.id, resetAt)
                                    },
                                    onEdit = { editingQuit = quit },
                                    onDelete = { deletingQuit = quit },
                                )
                                if (index < activeQuits.lastIndex) {
                                    HorizontalDivider(color = colors.border, thickness = 1.dp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showNewDialog) {
        QuitFormDialog(
            title = "New quit",
            initialInput = null,
            allowModeSelection = true,
            onDismiss = { showNewDialog = false },
            onConfirm = { input, mode ->
                showNewDialog = false
                onAddQuit(input, mode)
            },
        )
    }

    editingQuit?.let { quit ->
        QuitFormDialog(
            title = "Edit quit",
            initialInput = QuitInput(name = quit.name, icon = quit.icon),
            allowModeSelection = false,
            initialMode = quit.mode,
            onDismiss = { editingQuit = null },
            onConfirm = { input, _ ->
                editingQuit = null
                onEditQuit(quit.id, input)
            },
        )
    }

    resettingQuit?.let { quit ->
        AlertDialog(
            onDismissRequest = { resettingQuit = null },
            title = { Text("Start \"${quit.name}\" again?") },
            text = {
                Text("This logs a slip today and starts a new run from zero. Your best run and earned milestones are preserved.")
            },
            confirmButton = {
                Button(
                    onClick = {
                        resettingQuit = null
                        onResetQuit(quit.id)
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = colors.danger,
                        contentColor = colors.onDanger,
                    ),
                ) {
                    Text("Start again")
                }
            },
            dismissButton = {
                TextButton(onClick = { resettingQuit = null }) {
                    Text("Cancel")
                }
            },
        )
    }

    deletingQuit?.let { quit ->
        AlertDialog(
            onDismissRequest = { deletingQuit = null },
            title = { Text("Delete \"${quit.name}\"?") },
            text = { Text("This hides the quit from your active list while keeping historical stats.") },
            confirmButton = {
                Button(
                    onClick = {
                        deletingQuit = null
                        onDeleteQuit(quit.id)
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = colors.danger,
                        contentColor = colors.onDanger,
                    ),
                ) {
                    Text("Delete")
                }
            },
            dismissButton = {
                TextButton(onClick = { deletingQuit = null }) {
                    Text("Cancel")
                }
            },
        )
    }
}

@Composable
private fun QuitRowItem(
    quit: Quit,
    today: String,
    nowMillis: Long,
    onCheckinToday: (Boolean) -> Unit,
    onRequestReset: () -> Unit,
    onUndoResetToday: (String) -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val colors = LocalHabitingColors.current
    val days = remember(quit, today) { QuitRules.currentDays(quit, today) }
    val best = remember(quit, today) { QuitRules.bestDays(quit, today) }
    val nextMilestone = remember(days) { QuitRules.nextMilestone(days) }
    val totals = remember(quit, today) { QuitRules.quitTotals(quit, today) }
    val runStartAtMs = remember(quit) {
        runCatching { Instant.parse(QuitRules.runStart(quit).at).toEpochMilli() }.getOrDefault(nowMillis)
    }
    val elapsedMs = (nowMillis - runStartAtMs).coerceAtLeast(0L)
    val liveFraction = if (quit.mode == QuitMode.AUTOMATIC && nextMilestone != null && nextMilestone > 0) {
        val elapsedDays = elapsedMs.toDouble() / 86_400_000.0
        (elapsedDays / nextMilestone.toDouble()).toFloat().coerceIn(0f, 1f)
    } else null

    val todayReset = quit.resets.lastOrNull()?.takeIf { it.date == today }
    val isCheckedToday = quit.checkins.contains(today)
    var menuExpanded by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            QuitMilestoneRing(
                days = days,
                nextMilestone = nextMilestone,
                fractionOverride = liveFraction,
            )

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    HabitIconBadge(
                        icon = quit.icon,
                        fallbackVector = Icons.Outlined.Shield,
                        tintColor = colors.quitProgress,
                        size = 28.dp,
                    )
                    Text(
                        text = quit.name,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = colors.foreground,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                if (quit.mode == QuitMode.AUTOMATIC) {
                    Text(
                        text = formatElapsed(elapsedMs),
                        style = TextStyle(
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Medium,
                            fontFeatureSettings = "tnum",
                            color = colors.quitProgress,
                        ),
                    )
                } else {
                    Text(
                        text = if (isCheckedToday) "Confirmed today" else "Daily check-in pending",
                        fontSize = 13.sp,
                        color = if (isCheckedToday) colors.quitProgress else colors.foregroundMuted,
                    )
                }

                val milestoneText = nextMilestone?.let { "Next: ${it}d" } ?: "All milestones earned"
                Text(
                    text = "Best: ${best}d · $milestoneText · ${totals.slips} slips",
                    style = TextStyle(
                        fontSize = 12.sp,
                        fontFeatureSettings = "tnum",
                        color = colors.foregroundMuted,
                    ),
                )
            }

            Box {
                IconButton(
                    onClick = { menuExpanded = true },
                    modifier = Modifier.size(44.dp),
                ) {
                    Icon(
                        imageVector = Icons.Outlined.MoreVert,
                        contentDescription = "Quit options",
                        tint = colors.foregroundMuted,
                    )
                }
                DropdownMenu(
                    expanded = menuExpanded,
                    onDismissRequest = { menuExpanded = false },
                ) {
                    DropdownMenuItem(
                        text = { Text("Edit") },
                        onClick = {
                            menuExpanded = false
                            onEdit()
                        },
                    )
                    if (todayReset != null) {
                        DropdownMenuItem(
                            text = { Text("Undo today's slip") },
                            onClick = {
                                menuExpanded = false
                                onUndoResetToday(todayReset.at)
                            },
                        )
                    }
                    DropdownMenuItem(
                        text = { Text("Delete", color = colors.danger) },
                        onClick = {
                            menuExpanded = false
                            onDelete()
                        },
                    )
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            if (quit.mode == QuitMode.CHECKIN) {
                Button(
                    onClick = { onCheckinToday(!isCheckedToday) },
                    modifier = Modifier
                        .weight(1f)
                        .height(44.dp),
                    shape = RoundedCornerShape(8.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isCheckedToday) colors.quitTint else colors.quitProgress,
                        contentColor = if (isCheckedToday) colors.quitProgress else colors.onQuit,
                    ),
                ) {
                    if (isCheckedToday) {
                        Icon(
                            imageVector = Icons.Outlined.Check,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                    }
                    Text(
                        text = if (isCheckedToday) "Confirmed today" else "Confirm today",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Medium,
                    )
                }
            }
            OutlinedButton(
                onClick = onRequestReset,
                modifier = Modifier.height(44.dp),
                shape = RoundedCornerShape(8.dp),
                border = BorderStroke(1.dp, colors.borderStrong),
            ) {
                Text(
                    text = "Start again",
                    fontSize = 14.sp,
                    color = colors.foreground,
                )
            }
        }
    }
}

private fun formatElapsed(millis: Long): String {
    val totalSeconds = millis / 1000L
    val days = totalSeconds / 86_400L
    val hours = (totalSeconds % 86_400L) / 3600L
    val minutes = (totalSeconds % 3600L) / 60L
    val seconds = totalSeconds % 60L
    return "${days}d ${hours}h ${minutes}m ${seconds}s"
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun QuitFormDialog(
    title: String,
    initialInput: QuitInput?,
    allowModeSelection: Boolean,
    initialMode: QuitMode = QuitMode.AUTOMATIC,
    onDismiss: () -> Unit,
    onConfirm: (QuitInput, QuitMode) -> Unit,
) {
    val colors = LocalHabitingColors.current
    var name by remember { mutableStateOf(initialInput?.name ?: "") }
    var icon by remember { mutableStateOf(initialInput?.icon ?: "🚫") }
    var isCustom by remember(allowModeSelection) { mutableStateOf(true) }
    var mode by remember { mutableStateOf(initialMode) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title, fontWeight = FontWeight.SemiBold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (allowModeSelection) {
                    Text(
                        text = "Choose a preset or add your own",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium,
                        color = colors.foregroundMuted,
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        FilterChip(
                            selected = isCustom,
                            onClick = {
                                isCustom = true
                                name = ""
                                icon = ""
                            },
                            label = { Text("Custom", fontSize = 12.sp) },
                        )
                        val presets = listOf(
                            "Smoking" to "icon:smoking-no",
                            "Alcohol" to "icon:bottle",
                            "Drugs" to "icon:pill",
                            "Weed" to "icon:leaf",
                            "Porn" to "icon:ban",
                            "Video Games" to "icon:device-gamepad-2",
                            "Watching TV" to "icon:device-tv",
                            "Impulsive Shopping" to "icon:shopping-cart",
                            "Social Media" to "icon:device-mobile",
                            "Over Eating" to "icon:tools-kitchen-2",
                            "Junk" to "icon:pizza",
                            "Coffee" to "icon:coffee",
                            "Procrastination" to "icon:hourglass",
                            "Lie" to "icon:messages",
                            "Gambling" to "icon:coin",
                            "Sugar" to "icon:ice-cream",
                        )
                        presets.forEach { (presetName, presetIcon) ->
                            val selected = !isCustom && name.trim().equals(presetName, ignoreCase = true)
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    isCustom = false
                                    name = presetName
                                    icon = presetIcon
                                },
                                label = { Text(presetName, fontSize = 12.sp) },
                            )
                        }
                    }
                }

                if (!allowModeSelection || isCustom) {
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it },
                        label = { Text("What are you quitting?") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                Text(
                    text = "Icon",
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium,
                    color = colors.foregroundMuted,
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    PRESET_HABIT_ICONS.forEach { emoji ->
                        val selected = icon == emoji
                        Surface(
                            onClick = { icon = emoji },
                            shape = RoundedCornerShape(8.dp),
                            color = if (selected) colors.quitTint else colors.surfaceMuted,
                            border = if (selected) BorderStroke(1.5.dp, colors.quitProgress) else null,
                            modifier = Modifier.size(40.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(emoji, fontSize = 18.sp)
                            }
                        }
                    }
                }

                if (allowModeSelection) {
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        SegmentedButton(
                            selected = mode == QuitMode.AUTOMATIC,
                            onClick = { mode = QuitMode.AUTOMATIC },
                            shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                        ) {
                            Text("Automatic")
                        }
                        SegmentedButton(
                            selected = mode == QuitMode.CHECKIN,
                            onClick = { mode = QuitMode.CHECKIN },
                            shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                        ) {
                            Text("Check-in")
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onConfirm(
                        QuitInput(
                            name = name.trim(),
                            icon = icon.takeIf { it.isNotBlank() },
                        ),
                        mode,
                    )
                },
                enabled = name.trim().isNotEmpty(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = colors.quitProgress,
                    contentColor = colors.onQuit,
                ),
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        },
    )
}
