package com.habiting.app.domain

import com.habiting.app.data.model.Quit
import com.habiting.app.data.model.QuitEvent
import com.habiting.app.data.model.QuitMode

enum class QuitDayState {
    UNTRACKED,
    CONFIRMED,
    PRESUMED,
    PENDING,
    MISSED,
    RESET,
}

data class QuitTotals(
    val successful: Int,
    val slips: Int,
)

data class QuitDaySummary(
    val score: Double?,
    val onTrack: Int,
    val total: Int,
)

object QuitRules {
    val MILESTONES = listOf(1, 3, 7, 14, 21, 30, 45, 60, 90, 180, 365)

    fun isQuitDeleted(quit: Quit): Boolean = quit.deleted.lastOrNull()?.until == null && quit.deleted.isNotEmpty()

    private fun deletedOn(quit: Quit, day: String): Boolean {
        return quit.deleted.any { period ->
            period.from <= day && (period.until == null || day < period.until)
        }
    }

    fun quitDayState(quit: Quit, day: String, today: String): QuitDayState {
        if (day > today || day < quit.start.date || deletedOn(quit, day)) {
            return QuitDayState.UNTRACKED
        }
        if (quit.resets.any { it.date == day }) return QuitDayState.RESET
        if (quit.mode == QuitMode.AUTOMATIC) return QuitDayState.PRESUMED
        if (quit.checkins.contains(day)) return QuitDayState.CONFIRMED
        return if (day == today) QuitDayState.PENDING else QuitDayState.MISSED
    }

    fun runStart(quit: Quit): QuitEvent = quit.resets.lastOrNull() ?: quit.start

    fun currentDays(quit: Quit, today: String): Int {
        if (quit.mode == QuitMode.AUTOMATIC) {
            return maxOf(0, Dates.daysBetween(runStart(quit).date, today))
        }
        val floor = quit.resets.lastOrNull()?.date
        var day = if (quit.checkins.contains(today)) today else Dates.previousLocalDate(today)
        var count = 0
        while ((floor == null || day > floor) && quitDayState(quit, day, today) == QuitDayState.CONFIRMED) {
            count++
            day = Dates.previousLocalDate(day)
        }
        return count
    }

    fun bestDays(quit: Quit, today: String): Int {
        if (quit.mode == QuitMode.AUTOMATIC) {
            val starts = listOf(quit.start) + quit.resets
            return starts.mapIndexed { index, start ->
                val end = starts.getOrNull(index + 1)?.date ?: today
                maxOf(0, Dates.daysBetween(start.date, end))
            }.maxOrNull() ?: 0
        }
        var best = 0
        var run = 0
        var last: String? = null
        for (day in quit.checkins) {
            if (quitDayState(quit, day, today) != QuitDayState.CONFIRMED) {
                run = 0
                last = null
                continue
            }
            run = if (last != null && Dates.previousLocalDate(day) == last) run + 1 else 1
            last = day
            best = maxOf(best, run)
        }
        return best
    }

    fun nextMilestone(days: Int): Int? = MILESTONES.firstOrNull { it > days }

    fun earnedMilestones(best: Int): List<Int> = MILESTONES.filter { it <= best }

    fun quitTotals(quit: Quit, today: String): QuitTotals {
        var successful = 0
        var day = quit.start.date
        val slipDays = quit.resets.map { it.date }.toSet()
        while (day < today) {
            val state = quitDayState(quit, day, today)
            if (state == QuitDayState.CONFIRMED || state == QuitDayState.PRESUMED) {
                successful++
            }
            day = Dates.nextLocalDate(day)
        }
        if (quitDayState(quit, today, today) == QuitDayState.CONFIRMED) {
            successful++
        }
        return QuitTotals(successful = successful, slips = slipDays.size)
    }

    fun quitDaySummary(quits: List<Quit>, day: String, today: String): QuitDaySummary {
        var total = 0
        var onTrack = 0
        for (quit in quits) {
            val state = quitDayState(quit, day, today)
            if (state == QuitDayState.UNTRACKED || state == QuitDayState.PENDING) continue
            total++
            if (state == QuitDayState.CONFIRMED || state == QuitDayState.PRESUMED) {
                onTrack++
            }
        }
        return QuitDaySummary(
            score = if (total > 0) (100.0 * onTrack) / total else null,
            onTrack = onTrack,
            total = total,
        )
    }
}
