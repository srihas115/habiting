package com.habiting.app.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.ui.theme.LocalHabitingColors
import kotlin.math.roundToInt

@Composable
fun HabitDailyRing(
    score: Double?,
    modifier: Modifier = Modifier,
    size: Dp = 108.dp,
    strokeWidth: Dp = 5.dp,
) {
    val colors = LocalHabitingColors.current
    val targetFraction = ((score ?: 0.0) / 100.0).toFloat().coerceIn(0f, 1f)
    val animatedFraction by animateFloatAsState(
        targetValue = targetFraction,
        animationSpec = tween(durationMillis = 200),
        label = "habitRing",
    )

    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val strokePx = strokeWidth.toPx()
            val inset = strokePx / 2f
            val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
            val topLeft = Offset(inset, inset)

            drawArc(
                color = colors.surfaceMuted,
                startAngle = -90f,
                sweepAngle = 360f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round),
            )

            if (score != null && animatedFraction > 0f) {
                drawArc(
                    color = colors.habitProgress,
                    startAngle = -90f,
                    sweepAngle = 360f * animatedFraction,
                    useCenter = false,
                    topLeft = topLeft,
                    size = arcSize,
                    style = Stroke(width = strokePx, cap = StrokeCap.Round),
                )
            }
        }

        Text(
            text = if (score == null) "—" else "${score.roundToInt()}%",
            style = TextStyle(
                fontSize = 24.sp,
                fontWeight = FontWeight.Medium,
                fontFeatureSettings = "tnum",
                color = colors.foreground,
            ),
        )
    }
}

@Composable
fun QuitMilestoneRing(
    days: Int,
    nextMilestone: Int?,
    fractionOverride: Float? = null,
    modifier: Modifier = Modifier,
    size: Dp = 76.dp,
    strokeWidth: Dp = 4.dp,
) {
    val colors = LocalHabitingColors.current
    val targetFraction = fractionOverride ?: if (nextMilestone == null || nextMilestone <= 0) {
        1f
    } else {
        (days.toFloat() / nextMilestone.toFloat()).coerceIn(0f, 1f)
    }
    val animatedFraction by animateFloatAsState(
        targetValue = targetFraction,
        animationSpec = tween(durationMillis = 200),
        label = "quitRing",
    )

    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val strokePx = strokeWidth.toPx()
            val inset = strokePx / 2f
            val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
            val topLeft = Offset(inset, inset)

            drawArc(
                color = colors.surfaceMuted,
                startAngle = -90f,
                sweepAngle = 360f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round),
            )

            if (animatedFraction > 0f) {
                drawArc(
                    color = colors.quitProgress,
                    startAngle = -90f,
                    sweepAngle = 360f * animatedFraction,
                    useCenter = false,
                    topLeft = topLeft,
                    size = arcSize,
                    style = Stroke(width = strokePx, cap = StrokeCap.Round),
                )
            }
        }

        Text(
            text = "${days}d",
            style = TextStyle(
                fontSize = 18.sp,
                fontWeight = FontWeight.Medium,
                fontFeatureSettings = "tnum",
                color = colors.foreground,
            ),
        )
    }
}

@Composable
fun DualCalendarRing(
    dayNumber: Int,
    habitScore: Double?,
    quitScore: Double?,
    modifier: Modifier = Modifier,
    size: Dp = 36.dp,
) {
    val colors = LocalHabitingColors.current
    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val outerStroke = 3.dp.toPx()
            val outerInset = outerStroke / 2f
            val outerSize = Size(this.size.width - outerStroke, this.size.height - outerStroke)
            val outerTopLeft = Offset(outerInset, outerInset)

            if (habitScore == null) {
                drawArc(
                    color = colors.borderStrong.copy(alpha = 0.55f),
                    startAngle = -90f,
                    sweepAngle = 360f,
                    useCenter = false,
                    topLeft = outerTopLeft,
                    size = outerSize,
                    style = Stroke(
                        width = 1.5.dp.toPx(),
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(3f, 6f), 0f),
                    ),
                )
            } else {
                drawArc(
                    color = colors.surfaceMuted,
                    startAngle = -90f,
                    sweepAngle = 360f,
                    useCenter = false,
                    topLeft = outerTopLeft,
                    size = outerSize,
                    style = Stroke(width = outerStroke, cap = StrokeCap.Round),
                )
                val sweep = (360f * (habitScore / 100.0).toFloat()).coerceIn(0f, 360f)
                if (sweep > 0f) {
                    drawArc(
                        color = colors.habitProgress,
                        startAngle = -90f,
                        sweepAngle = sweep,
                        useCenter = false,
                        topLeft = outerTopLeft,
                        size = outerSize,
                        style = Stroke(width = outerStroke, cap = StrokeCap.Round),
                    )
                }
            }

            if (quitScore != null) {
                val innerStroke = 2.5.dp.toPx()
                val gap = outerStroke + 2.dp.toPx() + innerStroke / 2f
                val innerSize = Size(
                    (this.size.width - gap * 2f).coerceAtLeast(4f),
                    (this.size.height - gap * 2f).coerceAtLeast(4f),
                )
                val innerTopLeft = Offset(gap, gap)
                drawArc(
                    color = colors.surfaceMuted,
                    startAngle = -90f,
                    sweepAngle = 360f,
                    useCenter = false,
                    topLeft = innerTopLeft,
                    size = innerSize,
                    style = Stroke(width = innerStroke, cap = StrokeCap.Round),
                )
                val qSweep = (360f * (quitScore / 100.0).toFloat()).coerceIn(0f, 360f)
                if (qSweep > 0f) {
                    drawArc(
                        color = colors.quitProgress,
                        startAngle = -90f,
                        sweepAngle = qSweep,
                        useCenter = false,
                        topLeft = innerTopLeft,
                        size = innerSize,
                        style = Stroke(width = innerStroke, cap = StrokeCap.Round),
                    )
                }
            }
        }

        Text(
            text = dayNumber.toString(),
            style = TextStyle(
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium,
                fontFeatureSettings = "tnum",
                color = colors.foreground,
            ),
        )
    }
}
