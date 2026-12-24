package com.habiting.app

import com.habiting.app.data.model.CloudMutation
import com.habiting.app.data.model.HabitInput
import com.habiting.app.data.model.HabitSettings
import com.habiting.app.data.model.Quit
import com.habiting.app.data.model.QuitEvent
import com.habiting.app.data.model.QuitMode
import com.habiting.app.data.model.TrackerCommand
import com.habiting.app.data.model.TrackingType
import com.habiting.app.data.network.HabitingApi
import com.habiting.app.domain.PinHasher
import com.habiting.app.domain.QuitRules
import com.habiting.app.domain.Scoring
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DomainLogicTest {
    @Test
    fun proportionalDailyScoringMatchesWebContract() {
        val boolSettings = HabitSettings(
            id = "00000000-0000-0000-0000-000000000001",
            from = "2026-01-01",
            until = null,
            active = true,
            trackingType = TrackingType.BOOLEAN,
            target = 1,
        )
        val counterSettings = HabitSettings(
            id = "00000000-0000-0000-0000-000000000002",
            from = "2026-01-01",
            until = null,
            active = true,
            trackingType = TrackingType.COUNTER,
            target = 4,
            unit = "glasses",
        )
        val summary = Scoring.dailyProgress(
            listOf(
                boolSettings to 1,
                counterSettings to 2,
            ),
        )
        assertEquals(75.0, summary.score!!, 0.001)
        assertEquals(1, summary.completed)
        assertEquals(2, summary.total)
    }

    @Test
    fun pinHasherCreatesAndVerifiesFormat() {
        val hash = PinHasher.createPinHash("4291")
        assertTrue(hash.matches(Regex("^[0-9a-f]{16}:[0-9a-f]{64}$")))
        assertTrue(PinHasher.verifyPinHash("4291", hash))
        assertFalse(PinHasher.verifyPinHash("0000", hash))
    }

    @Test
    fun automaticQuitDaysAndBestRunPreserveHistory() {
        val quit = Quit(
            id = "00000000-0000-0000-0000-000000000010",
            name = "Sugar",
            mode = QuitMode.AUTOMATIC,
            createdAt = "2026-01-01T00:00:00Z",
            start = QuitEvent(at = "2026-01-01T00:00:00Z", date = "2026-01-01"),
            resets = listOf(QuitEvent(at = "2026-01-11T00:00:00Z", date = "2026-01-11")),
        )
        assertEquals(2, QuitRules.currentDays(quit, "2026-01-13"))
        assertEquals(10, QuitRules.bestDays(quit, "2026-01-13"))
    }

    @Test
    fun commandSerializationUsesExpectedDiscriminators() {
        val api = HabitingApi()
        val mutation = CloudMutation.Command(
            requestId = "00000000-0000-0000-0000-000000000099",
            command = TrackerCommand.Add(
                expectedToday = "2026-12-24",
                input = HabitInput(
                    name = "Read",
                    icon = "📚",
                    trackingType = TrackingType.COUNTER,
                    target = 20,
                    unit = "pages",
                ),
            ),
        )
        val encoded = api.json.encodeToString(CloudMutation.serializer(), mutation)
        assertTrue(encoded.contains("\"type\":\"command\""))
        assertTrue(encoded.contains("\"type\":\"add\""))
        assertTrue(encoded.contains("\"expectedToday\":\"2026-12-24\""))
    }
}
