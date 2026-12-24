package com.habiting.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.domain.Dates
import com.habiting.app.domain.QuitRules
import com.habiting.app.domain.Scoring
import com.habiting.app.ui.HabitingUiState
import com.habiting.app.ui.components.DualCalendarRing
import com.habiting.app.ui.theme.LocalHabitingColors
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import kotlin.math.roundToInt

@Composable
fun ProgressScreen(
    state: HabitingUiState,
) {
    val colors = LocalHabitingColors.current
    val data = state.data
    val today = state.today
    val todayLocal = remember(today) { LocalDate.parse(today) }
    var currentMonth by remember(todayLocal) { mutableStateOf(YearMonth.from(todayLocal)) }
    var inspectedDate by remember(today) { mutableStateOf(today) }

    val monthTitle = remember(currentMonth) {
        currentMonth.format(DateTimeFormatter.ofPattern("MMMM yyyy"))
    }

    val firstOfMonth = currentMonth.atDay(1)
    // Sunday = 0 .. Saturday = 6
    val leadingBlanks = firstOfMonth.dayOfWeek.value % 7
    val daysInMonth = currentMonth.lengthOfMonth()
    val totalCells = ((leadingBlanks + daysInMonth + 6) / 7) * 7

    val inspectedHabitView = remember(data, inspectedDate) {
        data?.let { Scoring.dayView(it, inspectedDate) }
    }
    val inspectedQuitSummary = remember(data, inspectedDate, today) {
        val quits = data?.quits ?: emptyList()
        if (quits.isEmpty()) null else QuitRules.quitDaySummary(quits, inspectedDate, today)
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
            text = "Progress",
            fontSize = 28.sp,
            fontWeight = FontWeight.SemiBold,
            color = colors.foreground,
        )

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
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    IconButton(
                        onClick = { currentMonth = currentMonth.minusMonths(1) },
                        modifier = Modifier.size(44.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.ChevronLeft,
                            contentDescription = "Previous month",
                            tint = colors.foreground,
                        )
                    }
                    Text(
                        text = monthTitle,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = colors.foreground,
                    )
                    IconButton(
                        onClick = { currentMonth = currentMonth.plusMonths(1) },
                        enabled = currentMonth < YearMonth.from(todayLocal),
                        modifier = Modifier.size(44.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.ChevronRight,
                            contentDescription = "Next month",
                            tint = if (currentMonth < YearMonth.from(todayLocal)) colors.foreground else colors.border,
                        )
                    }
                }

                Row(modifier = Modifier.fillMaxWidth()) {
                    listOf("S", "M", "T", "W", "T", "F", "S").forEach { label ->
                        Text(
                            text = label,
                            modifier = Modifier.weight(1f),
                            textAlign = TextAlign.Center,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            color = colors.foregroundMuted,
                        )
                    }
                }

                for (rowIdx in 0 until (totalCells / 7)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        for (colIdx in 0 until 7) {
                            val cellIndex = rowIdx * 7 + colIdx
                            val dayNum = cellIndex - leadingBlanks + 1
                            if (dayNum in 1..daysInMonth) {
                                val cellDate = currentMonth.atDay(dayNum).toString()
                                val isFuture = cellDate > today
                                val habitScore = if (data != null && !isFuture) {
                                    Scoring.dayView(data, cellDate).score
                                } else null
                                val quitScore = if (data?.quits != null && !isFuture) {
                                    QuitRules.quitDaySummary(data.quits, cellDate, today).score
                                } else null
                                val isSelected = cellDate == inspectedDate

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(46.dp)
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(if (isSelected) colors.surfaceMuted else colors.surface)
                                        .clickable(enabled = !isFuture) { inspectedDate = cellDate },
                                    contentAlignment = Alignment.Center,
                                ) {
                                    DualCalendarRing(
                                        dayNumber = dayNum,
                                        habitScore = habitScore,
                                        quitScore = quitScore,
                                    )
                                }
                            } else {
                                Spacer(modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }
            }
        }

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
                    text = Dates.formatFullDate(inspectedDate),
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = colors.foreground,
                )
                HorizontalDivider(color = colors.border, thickness = 1.dp)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = "Habits",
                        fontSize = 14.sp,
                        color = colors.foregroundMuted,
                    )
                    Text(
                        text = if (inspectedHabitView == null || inspectedHabitView.score == null) {
                            "No habits scheduled"
                        } else {
                            "${inspectedHabitView.score.roundToInt()}% (${inspectedHabitView.completed}/${inspectedHabitView.total})"
                        },
                        style = TextStyle(
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Medium,
                            fontFeatureSettings = "tnum",
                            color = colors.habitProgress,
                        ),
                    )
                }
                if (inspectedQuitSummary != null && inspectedQuitSummary.total > 0) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = "Quits",
                            fontSize = 14.sp,
                            color = colors.foregroundMuted,
                        )
                        Text(
                            text = "${inspectedQuitSummary.score?.roundToInt() ?: 0}% (${inspectedQuitSummary.onTrack}/${inspectedQuitSummary.total} on track)",
                            style = TextStyle(
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Medium,
                                fontFeatureSettings = "tnum",
                                color = colors.quitProgress,
                            ),
                        )
                    }
                }
            }
        }
    }
}
