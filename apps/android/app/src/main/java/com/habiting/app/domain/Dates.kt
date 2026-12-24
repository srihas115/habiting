package com.habiting.app.domain

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit

object Dates {
    private val isoDateFormatter: DateTimeFormatter = DateTimeFormatter.ISO_LOCAL_DATE

    fun localDateAt(instant: Instant, timeZone: String): String {
        val zone = ZoneId.of(timeZone)
        return instant.atZone(zone).toLocalDate().format(isoDateFormatter)
    }

    fun todayIn(timeZone: String): String = localDateAt(Instant.now(), timeZone)

    fun nextLocalDate(date: String): String =
        LocalDate.parse(date, isoDateFormatter).plusDays(1).format(isoDateFormatter)

    fun previousLocalDate(date: String): String =
        LocalDate.parse(date, isoDateFormatter).minusDays(1).format(isoDateFormatter)

    fun shiftDate(date: String, deltaDays: Long): String =
        LocalDate.parse(date, isoDateFormatter).plusDays(deltaDays).format(isoDateFormatter)

    fun daysBetween(from: String, to: String): Int {
        val start = LocalDate.parse(from, isoDateFormatter)
        val end = LocalDate.parse(to, isoDateFormatter)
        return ChronoUnit.DAYS.between(start, end).toInt()
    }

    fun formatDisplayDate(date: String): String {
        val local = LocalDate.parse(date, isoDateFormatter)
        return local.format(DateTimeFormatter.ofPattern("EEE, MMM d"))
    }

    fun formatFullDate(date: String): String {
        val local = LocalDate.parse(date, isoDateFormatter)
        return local.format(DateTimeFormatter.ofPattern("EEEE, MMM d, yyyy"))
    }
}
