package com.habiting.app.data.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.habiting.app.MainActivity
import com.habiting.app.R
import com.habiting.app.data.model.TrackerData
import com.habiting.app.data.model.TrackingType
import com.habiting.app.domain.Scoring
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime

private const val CHANNEL_ID = "habiting_reminders"
private const val PREFS_NAME = "habiting_reminder_prefs"
private const val KEY_CACHE = "scheduled_entries"
private const val EXTRA_ID = "reminder_id"
private const val EXTRA_TITLE = "reminder_title"
private const val EXTRA_BODY = "reminder_body"
private const val EXTRA_TIME = "reminder_time"
private const val EXTRA_TZ = "reminder_tz"

@kotlinx.serialization.Serializable
private data class CachedReminder(
    val id: String,
    val title: String,
    val body: String,
    val time: String,
    val timeZone: String,
)

/**
 * Schedules daily repeating local OS reminders on Android using AlarmManager
 * (inexact repeating to avoid privileged SCHEDULE_EXACT_ALARM requirements)
 * in the user's configured IANA timezone. Hidden habits are excluded.
 */
object NotificationScheduler {
    private val json = Json { ignoreUnknownKeys = true }

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (manager.getNotificationChannel(CHANNEL_ID) != null) return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Habit reminders",
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply {
            description = "Scheduled reminders for habits and checklist check-ins."
        }
        manager.createNotificationChannel(channel)
    }

    fun hasNotificationPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS,
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun scheduledCount(data: TrackerData?, today: String): Int {
        if (data == null) return 0
        var count = 0
        for (habit in data.habits) {
            if (habit.hidden == true) continue
            val settings = Scoring.settingsOn(habit, today) ?: continue
            if (!settings.active) continue
            if (settings.trackingType == TrackingType.CHECKLIST) {
                count += settings.items.orEmpty().count { !it.reminderTime.isNullOrBlank() }
            } else if (!settings.reminderTime.isNullOrBlank()) {
                count += 1
            }
        }
        return count
    }

    fun sync(context: Context, data: TrackerData?, today: String) {
        ensureChannel(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val previous = loadCache(prefs.getString(KEY_CACHE, null))
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        previous.forEach { alarmManager.cancel(pendingIntentFor(context, it)) }

        if (data == null || data.preferences?.notificationsEnabled != true) {
            prefs.edit().remove(KEY_CACHE).apply()
            return
        }

        val entries = buildList {
            for (habit in data.habits) {
                if (habit.hidden == true) continue
                val settings = Scoring.settingsOn(habit, today) ?: continue
                if (!settings.active) continue
                if (settings.trackingType == TrackingType.CHECKLIST) {
                    for (item in settings.items.orEmpty()) {
                        val time = item.reminderTime ?: continue
                        add(
                            CachedReminder(
                                id = "${habit.id}:${item.id}",
                                title = "${habit.name} — ${item.label}",
                                body = "Time for this check-in.",
                                time = time,
                                timeZone = data.timeZone,
                            ),
                        )
                    }
                } else {
                    val time = settings.reminderTime ?: continue
                    add(
                        CachedReminder(
                            id = habit.id,
                            title = habit.name,
                            body = "Time to log today’s progress.",
                            time = time,
                            timeZone = data.timeZone,
                        ),
                    )
                }
            }
        }

        prefs.edit().putString(KEY_CACHE, json.encodeToString(entries)).apply()
        entries.forEach { scheduleNext(context, alarmManager, it) }
    }

    fun clearAll(context: Context) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val previous = loadCache(prefs.getString(KEY_CACHE, null))
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        previous.forEach { alarmManager.cancel(pendingIntentFor(context, it)) }
        prefs.edit().remove(KEY_CACHE).apply()
    }

    fun rescheduleFromCache(context: Context) {
        ensureChannel(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        loadCache(prefs.getString(KEY_CACHE, null)).forEach {
            scheduleNext(context, alarmManager, it)
        }
    }

    fun sendTestNotification(context: Context) {
        ensureChannel(context)
        if (!hasNotificationPermission(context)) return
        showNotification(
            context = context,
            id = "habiting_test",
            title = "habiting reminder test",
            body = "Reminders are ready for your scheduled habits and check-ins.",
        )
    }

    internal fun scheduleNext(
        context: Context,
        alarmManager: AlarmManager,
        entry: CachedReminder,
    ) {
        val parts = entry.time.split(":")
        if (parts.size != 2) return
        val hour = parts[0].toIntOrNull() ?: return
        val minute = parts[1].toIntOrNull() ?: return
        if (hour !in 0..23 || minute !in 0..59) return

        val zone = runCatching { ZoneId.of(entry.timeZone) }.getOrDefault(ZoneId.systemDefault())
        val now = ZonedDateTime.now(zone)
        var trigger = ZonedDateTime.of(LocalDate.now(zone), LocalTime.of(hour, minute), zone)
        if (!trigger.isAfter(now)) {
            trigger = trigger.plusDays(1)
        }
        val intent = pendingIntentFor(context, entry)
        alarmManager.setInexactRepeating(
            AlarmManager.RTC_WAKEUP,
            trigger.toInstant().toEpochMilli(),
            AlarmManager.INTERVAL_DAY,
            intent,
        )
    }

    internal fun showNotification(context: Context, id: String, title: String, body: String) {
        if (!hasNotificationPermission(context)) return
        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentIntent = PendingIntent.getActivity(
            context,
            id.hashCode(),
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(contentIntent)
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(context).notify(id.hashCode(), notification)
    }

    private fun pendingIntentFor(context: Context, entry: CachedReminder): PendingIntent {
        val intent = Intent(context, HabitReminderReceiver::class.java).apply {
            putExtra(EXTRA_ID, entry.id)
            putExtra(EXTRA_TITLE, entry.title)
            putExtra(EXTRA_BODY, entry.body)
            putExtra(EXTRA_TIME, entry.time)
            putExtra(EXTRA_TZ, entry.timeZone)
        }
        return PendingIntent.getBroadcast(
            context,
            entry.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun loadCache(raw: String?): List<CachedReminder> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching { json.decodeFromString<List<CachedReminder>>(raw) }.getOrDefault(emptyList())
    }
}

class HabitReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra(EXTRA_ID) ?: return
        val title = intent.getStringExtra(EXTRA_TITLE) ?: return
        val body = intent.getStringExtra(EXTRA_BODY) ?: return
        NotificationScheduler.ensureChannel(context)
        NotificationScheduler.showNotification(context, id, title, body)
    }
}

class ReminderBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            NotificationScheduler.rescheduleFromCache(context)
        }
    }
}
