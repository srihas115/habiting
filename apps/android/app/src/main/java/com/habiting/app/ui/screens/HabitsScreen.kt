package com.habiting.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Remove
import androidx.compose.material.icons.outlined.SwapVert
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.data.model.DeleteTiming
import com.habiting.app.data.model.HabitInput
import com.habiting.app.data.model.SortField
import com.habiting.app.data.model.SortOrder
import com.habiting.app.data.model.SortPreference
import com.habiting.app.data.model.TrackingType
import com.habiting.app.domain.Dates
import com.habiting.app.domain.HabitDayRow
import com.habiting.app.domain.Scoring
import com.habiting.app.ui.HabitingUiState
import com.habiting.app.ui.components.HabitDailyRing
import com.habiting.app.ui.components.HabitIconBadge
import com.habiting.app.ui.components.PRESET_HABIT_ICONS
import com.habiting.app.ui.theme.LocalHabitingColors

@Composable
fun HabitsScreen(
    state: HabitingUiState,
    onShiftDate: (Long) -> Unit,
    onSelectToday: () -> Unit,
    onRefresh: () -> Unit,
    onDeltaHabit: (habitId: String, date: String, delta: Int) -> Unit,
    onAddHabit: (HabitInput) -> Unit,
    onEditHabit: (habitId: String, input: HabitInput, startsToday: Boolean) -> Unit,
    onDeleteHabit: (habitId: String, startsToday: Boolean) -> Unit,
    onSetSort: (SortPreference) -> Unit,
) {
    val colors = LocalHabitingColors.current
    val data = state.data
    val selectedDate = state.selectedDate
    val today = state.today
    val isToday = selectedDate == today

    val dayView = remember(data, selectedDate) {
        data?.let { Scoring.dayView(it, selectedDate) }
    }
    val currentSort = data?.preferences?.habitSort ?: SortPreference()
    val moveCompleted = data?.preferences?.moveCompletedToBottom ?: false
    val sortedRows = remember(dayView, currentSort, moveCompleted) {
        dayView?.let { Scoring.sortHabits(it.rows, currentSort, moveCompleted) } ?: emptyList()
    }

    var showNewDialog by remember { mutableStateOf(false) }
    var editingRow by remember { mutableStateOf<HabitDayRow?>(null) }
    var deletingRow by remember { mutableStateOf<HabitDayRow?>(null) }
    var showSortMenu by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.background),
    ) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = "Habits",
                fontSize = 28.sp,
                fontWeight = FontWeight.SemiBold,
                color = colors.foreground,
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box {
                    IconButton(onClick = { showSortMenu = true }) {
                        Icon(
                            imageVector = Icons.Outlined.SwapVert,
                            contentDescription = "Sort habits",
                            tint = colors.foregroundMuted,
                        )
                    }
                    DropdownMenu(
                        expanded = showSortMenu,
                        onDismissRequest = { showSortMenu = false },
                    ) {
                        listOf(
                            SortField.CUSTOM to "Custom order",
                            SortField.NAME to "Name",
                            SortField.PROGRESS to "Progress",
                            SortField.START to "Start date",
                        ).forEach { (field, label) ->
                            val selected = currentSort.by == field
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        text = if (selected) {
                                            "$label (${if (currentSort.order == SortOrder.ASC) "Asc" else "Desc"})"
                                        } else {
                                            label
                                        },
                                        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                    )
                                },
                                onClick = {
                                    showSortMenu = false
                                    val nextOrder = if (selected && currentSort.order == SortOrder.ASC) {
                                        SortOrder.DESC
                                    } else {
                                        SortOrder.ASC
                                    }
                                    onSetSort(SortPreference(by = field, order = nextOrder))
                                },
                            )
                        }
                    }
                }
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
                        containerColor = colors.primary,
                        contentColor = colors.onPrimary,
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
                color = colors.habitProgress,
                trackColor = colors.surfaceMuted,
            )
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            // Date navigator + daily ring summary panel
            item {
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    color = colors.surface,
                    border = BorderStroke(1.dp, colors.border),
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            IconButton(
                                onClick = { onShiftDate(-1) },
                                modifier = Modifier.size(44.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.ChevronLeft,
                                    contentDescription = "Previous day",
                                    tint = colors.foreground,
                                )
                            }
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.clickable(enabled = !isToday) { onSelectToday() },
                            ) {
                                Text(
                                    text = if (isToday) "Today" else Dates.formatDisplayDate(selectedDate),
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = colors.foreground,
                                )
                                Text(
                                    text = selectedDate,
                                    style = TextStyle(
                                        fontSize = 12.sp,
                                        fontFeatureSettings = "tnum",
                                        color = colors.foregroundMuted,
                                    ),
                                )
                            }
                            IconButton(
                                onClick = { onShiftDate(1) },
                                enabled = !isToday,
                                modifier = Modifier.size(44.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.ChevronRight,
                                    contentDescription = "Next day",
                                    tint = if (isToday) colors.border else colors.foreground,
                                )
                            }
                        }

                        HorizontalDivider(color = colors.border, thickness = 1.dp)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(20.dp),
                        ) {
                            HabitDailyRing(score = dayView?.score)
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(
                                    text = if (dayView == null || dayView.total == 0) {
                                        "No habits scheduled"
                                    } else {
                                        "${dayView.completed} of ${dayView.total} completed"
                                    },
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = colors.foreground,
                                )
                                Text(
                                    text = "Every increment counts toward your daily score.",
                                    fontSize = 13.sp,
                                    color = colors.foregroundMuted,
                                )
                            }
                        }
                    }
                }
            }

            // Calm Paper List of habits
            if (sortedRows.isEmpty()) {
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
                                text = "No habits for this day",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Medium,
                                color = colors.foreground,
                            )
                            Text(
                                text = "Tap New to add a daily checkbox or counter habit.",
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
                            sortedRows.forEachIndexed { index, row ->
                                HabitRowItem(
                                    row = row,
                                    onToggleBoolean = {
                                        val delta = if (row.count >= 1) -1 else 1
                                        onDeltaHabit(row.habit.id, selectedDate, delta)
                                    },
                                    onIncrement = { onDeltaHabit(row.habit.id, selectedDate, 1) },
                                    onDecrement = { onDeltaHabit(row.habit.id, selectedDate, -1) },
                                    onEdit = { editingRow = row },
                                    onDelete = {
                                        val timing = data?.preferences?.deleteTiming ?: DeleteTiming.ASK
                                        when (timing) {
                                            DeleteTiming.NOW -> onDeleteHabit(row.habit.id, true)
                                            DeleteTiming.TOMORROW -> onDeleteHabit(row.habit.id, false)
                                            DeleteTiming.ASK -> deletingRow = row
                                        }
                                    },
                                )
                                if (index < sortedRows.lastIndex) {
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
        HabitFormDialog(
            title = "New habit",
            initialInput = null,
            onDismiss = { showNewDialog = false },
            onConfirm = { input, _ ->
                showNewDialog = false
                onAddHabit(input)
            },
        )
    }

    editingRow?.let { row ->
        HabitFormDialog(
            title = "Edit habit",
            initialInput = HabitInput(
                name = row.habit.name,
                icon = row.habit.icon,
                trackingType = row.settings.trackingType,
                target = row.settings.target,
                unit = row.settings.unit,
            ),
            showStartsTodayToggle = true,
            onDismiss = { editingRow = null },
            onConfirm = { input, startsToday ->
                editingRow = null
                onEditHabit(row.habit.id, input, startsToday)
            },
        )
    }

    deletingRow?.let { row ->
        AlertDialog(
            onDismissRequest = { deletingRow = null },
            title = { Text("Delete \"${row.habit.name}\"?") },
            text = {
                Text("Choose whether to remove this habit starting today or starting tomorrow so today's score stays intact.")
            },
            confirmButton = {
                Button(
                    onClick = {
                        deletingRow = null
                        onDeleteHabit(row.habit.id, true)
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = colors.danger,
                        contentColor = colors.onDanger,
                    ),
                ) {
                    Text("From today")
                }
            },
            dismissButton = {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    TextButton(onClick = { deletingRow = null }) {
                        Text("Cancel")
                    }
                    OutlinedButton(
                        onClick = {
                            deletingRow = null
                            onDeleteHabit(row.habit.id, false)
                        },
                    ) {
                        Text("From tomorrow")
                    }
                }
            },
        )
    }
}

@Composable
private fun HabitRowItem(
    row: HabitDayRow,
    onToggleBoolean: () -> Unit,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val colors = LocalHabitingColors.current
    val isComplete = row.fraction >= 1.0
    var menuExpanded by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            HabitIconBadge(icon = row.habit.icon)

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = row.habit.name,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Medium,
                    color = colors.foreground,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                if (row.settings.trackingType == TrackingType.COUNTER) {
                    val unitText = row.settings.unit.takeIf { it.isNotBlank() }?.let { " $it" } ?: ""
                    Text(
                        text = "${row.count} / ${row.settings.target}$unitText",
                        style = TextStyle(
                            fontSize = 13.sp,
                            fontFeatureSettings = "tnum",
                            color = colors.foregroundMuted,
                        ),
                    )
                }
            }

            if (row.settings.trackingType == TrackingType.BOOLEAN) {
                Surface(
                    onClick = onToggleBoolean,
                    shape = CircleShape,
                    color = if (isComplete) colors.habitTint else colors.surface,
                    border = BorderStroke(
                        width = if (isComplete) 1.5.dp else 1.5.dp,
                        color = if (isComplete) colors.habitProgress else colors.borderStrong,
                    ),
                    modifier = Modifier.size(44.dp),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        if (isComplete) {
                            Icon(
                                imageVector = Icons.Outlined.Check,
                                contentDescription = "Completed",
                                tint = colors.habitProgress,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                    }
                }
            } else {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Surface(
                        onClick = onDecrement,
                        enabled = row.count > 0,
                        shape = RoundedCornerShape(8.dp),
                        color = colors.surfaceMuted,
                        border = BorderStroke(1.dp, colors.borderStrong.copy(alpha = 0.5f)),
                        modifier = Modifier.size(44.dp),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Outlined.Remove,
                                contentDescription = "Decrease",
                                tint = if (row.count > 0) colors.foreground else colors.foregroundMuted.copy(alpha = 0.4f),
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    }
                    Surface(
                        onClick = onIncrement,
                        enabled = row.count < row.settings.target,
                        shape = RoundedCornerShape(8.dp),
                        color = if (isComplete) colors.habitTint else colors.primary,
                        modifier = Modifier.size(44.dp),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Outlined.Add,
                                contentDescription = "Increase",
                                tint = if (isComplete) colors.habitProgress else colors.onPrimary,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    }
                }
            }

            Box {
                IconButton(
                    onClick = { menuExpanded = true },
                    modifier = Modifier.size(44.dp),
                ) {
                    Icon(
                        imageVector = Icons.Outlined.MoreVert,
                        contentDescription = "Habit options",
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

        if (row.settings.trackingType == TrackingType.COUNTER) {
            LinearProgressIndicator(
                progress = { row.fraction.toFloat() },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp)
                    .clip(RoundedCornerShape(999.dp)),
                color = colors.habitProgress,
                trackColor = colors.surfaceMuted,
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun HabitFormDialog(
    title: String,
    initialInput: HabitInput?,
    showStartsTodayToggle: Boolean = false,
    onDismiss: () -> Unit,
    onConfirm: (HabitInput, Boolean) -> Unit,
) {
    val colors = LocalHabitingColors.current
    var name by remember { mutableStateOf(initialInput?.name ?: "") }
    var icon by remember { mutableStateOf(initialInput?.icon ?: "💧") }
    var isCustom by remember(initialInput) { mutableStateOf(true) }
    var trackingType by remember { mutableStateOf(initialInput?.trackingType ?: TrackingType.BOOLEAN) }
    var targetText by remember { mutableStateOf((initialInput?.target ?: 8).toString()) }
    var unit by remember { mutableStateOf(initialInput?.unit ?: "") }
    var startsToday by remember { mutableStateOf(true) }

    val parsedTarget = targetText.toIntOrNull()
    val isValid = name.trim().isNotEmpty() &&
        (trackingType == TrackingType.BOOLEAN || (parsedTarget != null && parsedTarget in 1..1_000_000))

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title, fontWeight = FontWeight.SemiBold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (initialInput == null) {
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
                                trackingType = TrackingType.BOOLEAN
                                targetText = "1"
                                unit = ""
                            },
                            label = { Text("Custom", fontSize = 12.sp) },
                        )
                        val presets = listOf(
                            Triple("Reading", "icon:book", Triple(TrackingType.COUNTER, "10", "pages")),
                            Triple("Gym", "icon:barbell", Triple(TrackingType.BOOLEAN, "1", "")),
                            Triple("Drink water", "icon:droplet", Triple(TrackingType.COUNTER, "8", "glasses")),
                            Triple("Walk", "icon:walk", Triple(TrackingType.COUNTER, "30", "minutes")),
                            Triple("Meditate", "icon:yoga", Triple(TrackingType.COUNTER, "10", "minutes")),
                            Triple("Journal", "icon:pencil", Triple(TrackingType.BOOLEAN, "1", "")),
                        )
                        presets.forEach { (presetName, presetIcon, config) ->
                            val selected = !isCustom && name.trim().equals(presetName, ignoreCase = true)
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    isCustom = false
                                    name = presetName
                                    icon = presetIcon
                                    trackingType = config.first
                                    targetText = config.second
                                    unit = config.third
                                },
                                label = { Text(presetName, fontSize = 12.sp) },
                            )
                        }
                    }
                }

                if (initialInput != null || isCustom) {
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it },
                        label = { Text("Habit name") },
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
                            color = if (selected) colors.habitTint else colors.surfaceMuted,
                            border = if (selected) BorderStroke(1.5.dp, colors.habitProgress) else null,
                            modifier = Modifier.size(40.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(emoji, fontSize = 18.sp)
                            }
                        }
                    }
                }

                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    SegmentedButton(
                        selected = trackingType == TrackingType.BOOLEAN,
                        onClick = { trackingType = TrackingType.BOOLEAN },
                        shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                    ) {
                        Text("Check-off")
                    }
                    SegmentedButton(
                        selected = trackingType == TrackingType.COUNTER,
                        onClick = { trackingType = TrackingType.COUNTER },
                        shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                    ) {
                        Text("Counter")
                    }
                }

                if (trackingType == TrackingType.COUNTER) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = targetText,
                            onValueChange = { if (it.all { ch -> ch.isDigit() }) targetText = it },
                            label = { Text("Target") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        OutlinedTextField(
                            value = unit,
                            onValueChange = { unit = it },
                            label = { Text("Unit (optional)") },
                            singleLine = true,
                            modifier = Modifier.weight(1.2f),
                        )
                    }
                }

                if (showStartsTodayToggle) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { startsToday = !startsToday },
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = if (startsToday) "Apply changes today" else "Apply changes tomorrow",
                            fontSize = 13.sp,
                            color = colors.foregroundMuted,
                        )
                        Text(
                            text = "Switch",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            color = colors.primary,
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val finalTarget = if (trackingType == TrackingType.BOOLEAN) 1 else (parsedTarget ?: 1)
                    val finalUnit = if (trackingType == TrackingType.BOOLEAN) "" else unit.trim()
                    onConfirm(
                        HabitInput(
                            name = name.trim(),
                            icon = icon.takeIf { it.isNotBlank() },
                            trackingType = trackingType,
                            target = finalTarget,
                            unit = finalUnit,
                        ),
                        startsToday,
                    )
                },
                enabled = isValid,
                colors = ButtonDefaults.buttonColors(
                    containerColor = colors.primary,
                    contentColor = colors.onPrimary,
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
