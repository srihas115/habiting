package com.habiting.app.data.model

import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.JsonClassDiscriminator

/**
 * Serializes a nullable String such that `null` is always emitted as JSON `null`
 * even when `Json { explicitNulls = false }` is active (required for Zod `.nullable()` fields
 * like `HabitSettings.until` and `QuitDeletedPeriod.until`).
 */
@OptIn(ExperimentalSerializationApi::class)
object AlwaysNullableStringSerializer : KSerializer<String?> {
    override val descriptor: SerialDescriptor =
        PrimitiveSerialDescriptor("AlwaysNullableString", PrimitiveKind.STRING)

    override fun serialize(encoder: Encoder, value: String?) {
        if (value == null) {
            encoder.encodeNull()
        } else {
            encoder.encodeString(value)
        }
    }

    override fun deserialize(decoder: Decoder): String? {
        return if (decoder.decodeNotNullMark()) decoder.decodeString() else decoder.decodeNull()
    }
}

@Serializable
data class ChecklistItem(
    val id: String,
    val label: String,
    val reminderTime: String? = null,
)

@Serializable
enum class TrackingType {
    @SerialName("boolean") BOOLEAN,
    @SerialName("counter") COUNTER,
    @SerialName("checklist") CHECKLIST,
}

@Serializable
enum class DeleteTiming {
    @SerialName("now") NOW,
    @SerialName("tomorrow") TOMORROW,
    @SerialName("ask") ASK,
}

@Serializable
enum class SortField {
    @SerialName("custom") CUSTOM,
    @SerialName("start") START,
    @SerialName("progress") PROGRESS,
    @SerialName("name") NAME,
}

@Serializable
enum class SortOrder {
    @SerialName("asc") ASC,
    @SerialName("desc") DESC,
}

@Serializable
data class SortPreference(
    val by: SortField = SortField.CUSTOM,
    val order: SortOrder = SortOrder.ASC,
)

@Serializable
enum class QuitMode {
    @SerialName("automatic") AUTOMATIC,
    @SerialName("checkin") CHECKIN,
}

@Serializable
data class HabitInput(
    val name: String,
    val icon: String? = null,
    val trackingType: TrackingType,
    val target: Int,
    val unit: String = "",
    val reminderTime: String? = null,
    val items: List<ChecklistItem>? = null,
)

@Serializable
data class HabitSettings(
    val id: String,
    val from: String,
    @Serializable(with = AlwaysNullableStringSerializer::class)
    val until: String? = null,
    val active: Boolean,
    val trackingType: TrackingType,
    val target: Int,
    val unit: String = "",
    val reminderTime: String? = null,
    val items: List<ChecklistItem>? = null,
)

@Serializable
data class LocalHabit(
    val id: String,
    val name: String,
    val icon: String? = null,
    val hidden: Boolean? = null,
    val createdAt: String,
    val settings: List<HabitSettings>,
)

@Serializable
data class ProgressEntry(
    val habitId: String,
    val date: String,
    val settingsId: String,
    val count: Int,
    val targetSnapshot: Int,
    val typeSnapshot: TrackingType,
    val unitSnapshot: String,
    val checkedItems: List<String>? = null,
    val itemsSnapshot: List<ChecklistItem>? = null,
    val recordedTimeZone: String,
    val version: Int,
    val updatedAt: String,
)

@Serializable
data class QuitEvent(
    val at: String,
    val date: String,
)

@Serializable
data class QuitDeletedPeriod(
    val from: String,
    @Serializable(with = AlwaysNullableStringSerializer::class)
    val until: String? = null,
)

@Serializable
data class QuitInput(
    val name: String,
    val icon: String? = null,
)

@Serializable
data class Quit(
    val id: String,
    val name: String,
    val icon: String? = null,
    val mode: QuitMode,
    val createdAt: String,
    val start: QuitEvent,
    val resets: List<QuitEvent> = emptyList(),
    val checkins: List<String> = emptyList(),
    val deleted: List<QuitDeletedPeriod> = emptyList(),
)

@Serializable
data class TrackerPreferences(
    val deleteTiming: DeleteTiming? = null,
    val habitSort: SortPreference? = null,
    val quitSort: SortPreference? = null,
    val moveCompletedToBottom: Boolean? = null,
    val confirmQuitReset: Boolean? = null,
    val notificationsEnabled: Boolean? = null,
    val showWhatsNew: Boolean? = null,
    val pinHash: String? = null,
)

@Serializable
data class TrackerData(
    val format: String = "habiting-local",
    val version: Int = 1,
    val timeZone: String,
    val createdAt: String? = null,
    val preferences: TrackerPreferences? = null,
    val habits: List<LocalHabit> = emptyList(),
    val progress: List<ProgressEntry> = emptyList(),
    val quits: List<Quit>? = null,
)

@Serializable
data class CloudDocument(
    val mode: String? = null,
    val localOwnerKey: String? = null,
    val accountId: String,
    val revision: Int,
    val data: TrackerData? = null,
    val serverTime: String,
)

@OptIn(ExperimentalSerializationApi::class)
@Serializable
@JsonClassDiscriminator("type")
sealed interface TrackerCommand {
    val expectedToday: String

    @Serializable
    @SerialName("add")
    data class Add(
        override val expectedToday: String,
        val input: HabitInput,
    ) : TrackerCommand

    @Serializable
    @SerialName("timezone")
    data class Timezone(
        override val expectedToday: String,
        val timeZone: String,
    ) : TrackerCommand

    @Serializable
    @SerialName("edit")
    data class Edit(
        override val expectedToday: String,
        val habitId: String,
        val input: HabitInput,
        val startsToday: Boolean? = null,
    ) : TrackerCommand

    @Serializable
    @SerialName("active")
    data class Active(
        override val expectedToday: String,
        val habitId: String,
        val active: Boolean,
        val startsToday: Boolean? = null,
    ) : TrackerCommand

    @Serializable
    @SerialName("preferences")
    data class Preferences(
        override val expectedToday: String,
        val deleteTiming: DeleteTiming? = null,
        val moveCompletedToBottom: Boolean? = null,
        val notificationsEnabled: Boolean? = null,
        val pinHash: String? = null,
    ) : TrackerCommand

    @Serializable
    @SerialName("sort")
    data class Sort(
        override val expectedToday: String,
        val target: String,
        val sort: SortPreference,
    ) : TrackerCommand

    @Serializable
    @SerialName("reorder")
    data class Reorder(
        override val expectedToday: String,
        val target: String,
        val ids: List<String>,
    ) : TrackerCommand

    @Serializable
    @SerialName("clearAll")
    data class ClearAll(
        override val expectedToday: String,
    ) : TrackerCommand

    @Serializable
    @SerialName("purge")
    data class Purge(
        override val expectedToday: String,
        val habitIds: List<String>,
    ) : TrackerCommand

    @Serializable
    @SerialName("delta")
    data class Delta(
        override val expectedToday: String,
        val habitId: String,
        val date: String,
        val delta: Int,
    ) : TrackerCommand

    @Serializable
    @SerialName("check")
    data class Check(
        override val expectedToday: String,
        val habitId: String,
        val date: String,
        val checked: Boolean,
        val expectedVersion: Int,
    ) : TrackerCommand

    @Serializable
    @SerialName("checkItem")
    data class CheckItem(
        override val expectedToday: String,
        val habitId: String,
        val date: String,
        val itemId: String,
        val checked: Boolean,
        val expectedVersion: Int,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitAdd")
    data class QuitAdd(
        override val expectedToday: String,
        val input: QuitInput,
        val mode: QuitMode,
        val startedAt: String? = null,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitEdit")
    data class QuitEdit(
        override val expectedToday: String,
        val quitId: String,
        val input: QuitInput,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitReset")
    data class QuitReset(
        override val expectedToday: String,
        val quitId: String,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitUndoReset")
    data class QuitUndoReset(
        override val expectedToday: String,
        val quitId: String,
        val at: String,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitCheckin")
    data class QuitCheckin(
        override val expectedToday: String,
        val quitId: String,
        val date: String,
        val checked: Boolean,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitDelete")
    data class QuitDelete(
        override val expectedToday: String,
        val quitId: String,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitRestore")
    data class QuitRestore(
        override val expectedToday: String,
        val quitId: String,
    ) : TrackerCommand

    @Serializable
    @SerialName("quitPurge")
    data class QuitPurge(
        override val expectedToday: String,
        val quitIds: List<String>,
    ) : TrackerCommand
}

@OptIn(ExperimentalSerializationApi::class)
@Serializable
@JsonClassDiscriminator("type")
sealed interface CloudMutation {
    val requestId: String

    @Serializable
    @SerialName("initialize")
    data class Initialize(
        override val requestId: String,
        val timeZone: String,
    ) : CloudMutation

    @Serializable
    @SerialName("import")
    data class Import(
        override val requestId: String,
        val data: TrackerData,
        val expectedRevision: Int,
    ) : CloudMutation

    @Serializable
    @SerialName("command")
    data class Command(
        override val requestId: String,
        val command: TrackerCommand,
    ) : CloudMutation
}
