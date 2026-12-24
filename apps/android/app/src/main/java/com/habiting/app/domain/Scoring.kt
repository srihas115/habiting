package com.habiting.app.domain

import com.habiting.app.data.model.HabitSettings
import com.habiting.app.data.model.LocalHabit
import com.habiting.app.data.model.ProgressEntry
import com.habiting.app.data.model.SortField
import com.habiting.app.data.model.SortOrder
import com.habiting.app.data.model.SortPreference
import com.habiting.app.data.model.TrackerData
import com.habiting.app.data.model.TrackingType

data class HabitDayRow(
    val habit: LocalHabit,
    val settings: HabitSettings,
    val entry: ProgressEntry?,
    val count: Int,
    val fraction: Double,
)

data class DailyProgressSummary(
    val score: Double?,
    val completed: Int,
    val total: Int,
)

data class DayViewResult(
    val rows: List<HabitDayRow>,
    val score: Double?,
    val completed: Int,
    val total: Int,
)

object Scoring {
    fun progressFraction(type: TrackingType, count: Int, target: Int): Double {
        if (target <= 0) return 0.0
        val effectiveTarget = if (type == TrackingType.BOOLEAN) 1 else target
        return (count.toDouble() / effectiveTarget.toDouble()).coerceIn(0.0, 1.0)
    }

    fun dailyProgress(items: List<Pair<HabitSettings, Int>>): DailyProgressSummary {
        if (items.isEmpty()) {
            return DailyProgressSummary(score = null, completed = 0, total = 0)
        }
        val fractions = items.map { (settings, count) ->
            progressFraction(settings.trackingType, count, settings.target)
        }
        val avg = (fractions.sum() / fractions.size) * 100.0
        return DailyProgressSummary(
            score = avg.coerceIn(0.0, 100.0),
            completed = fractions.count { it == 1.0 },
            total = items.size,
        )
    }

    fun settingsOn(habit: LocalHabit, day: String): HabitSettings? {
        return habit.settings.find { item ->
            item.from <= day && (item.until == null || day < item.until)
        }
    }

    fun dayView(data: TrackerData, day: String): DayViewResult {
        val rows = data.habits.mapNotNull { habit ->
            val settings = settingsOn(habit, day) ?: return@mapNotNull null
            if (!settings.active) return@mapNotNull null
            val entry = data.progress.find { it.habitId == habit.id && it.date == day }
            val count = entry?.count ?: 0
            val fraction = progressFraction(settings.trackingType, count, settings.target)
            HabitDayRow(
                habit = habit,
                settings = settings,
                entry = entry,
                count = count,
                fraction = fraction,
            )
        }
        val summary = dailyProgress(rows.map { it.settings to it.count })
        return DayViewResult(
            rows = rows,
            score = summary.score,
            completed = summary.completed,
            total = summary.total,
        )
    }

    fun sortHabits(
        rows: List<HabitDayRow>,
        sort: SortPreference,
        moveCompletedToBottom: Boolean,
    ): List<HabitDayRow> {
        val sorted = when (sort.by) {
            SortField.CUSTOM -> {
                if (sort.order == SortOrder.DESC) rows.reversed() else rows
            }
            SortField.START -> {
                val base = rows.sortedBy { it.habit.createdAt }
                if (sort.order == SortOrder.DESC) base.reversed() else base
            }
            SortField.PROGRESS -> {
                val base = rows.sortedBy { it.fraction }
                if (sort.order == SortOrder.DESC) base.reversed() else base
            }
            SortField.NAME -> {
                val base = rows.sortedWith(compareBy(String.CASE_INSENSITIVE_ORDER) { it.habit.name })
                if (sort.order == SortOrder.DESC) base.reversed() else base
            }
        }
        if (!moveCompletedToBottom) return sorted
        val incomplete = sorted.filter { it.fraction < 1.0 }
        val complete = sorted.filter { it.fraction >= 1.0 }
        return incomplete + complete
    }
}
