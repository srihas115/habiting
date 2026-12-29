package com.habiting.app.ui.components

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bedtime
import androidx.compose.material.icons.outlined.Block
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Casino
import androidx.compose.material.icons.outlined.DirectionsRun
import androidx.compose.material.icons.outlined.Eco
import androidx.compose.material.icons.outlined.Fastfood
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.Grain
import androidx.compose.material.icons.outlined.HourglassEmpty
import androidx.compose.material.icons.outlined.Icecream
import androidx.compose.material.icons.outlined.LocalCafe
import androidx.compose.material.icons.outlined.LocalDrink
import androidx.compose.material.icons.outlined.Medication
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.PhoneAndroid
import androidx.compose.material.icons.outlined.Restaurant
import androidx.compose.material.icons.outlined.SelfImprovement
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material.icons.outlined.SmokeFree
import androidx.compose.material.icons.outlined.SportsEsports
import androidx.compose.material.icons.outlined.Tv
import androidx.compose.material.icons.outlined.WaterDrop
import androidx.compose.material.icons.outlined.WineBar
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.ui.theme.LocalHabitingColors

val PRESET_HABIT_ICONS = listOf(
    "💧", "📚", "🏃", "🧘", "💪", "🥗", "😴", "✍️",
    "🚫", "🚭", "🍷", "📱", "🧠", "🌿", "☀️", "🎯",
)

@Composable
fun HabitIconBadge(
    icon: String?,
    fallbackVector: ImageVector = Icons.Outlined.CheckCircle,
    tintColor: androidx.compose.ui.graphics.Color? = null,
    size: Dp = 36.dp,
) {
    val colors = LocalHabitingColors.current
    val resolvedTint = tintColor ?: colors.primary

    Box(
        modifier = Modifier
            .size(size)
            .clip(RoundedCornerShape(8.dp))
            .background(colors.surfaceMuted),
        contentAlignment = Alignment.Center,
    ) {
        when {
            icon.isNullOrBlank() -> {
                Icon(
                    imageVector = fallbackVector,
                    contentDescription = null,
                    tint = resolvedTint,
                    modifier = Modifier.size(20.dp),
                )
            }
            icon.startsWith("data:image/") -> {
                val bitmap = remember(icon) {
                    runCatching {
                        val base64 = icon.substringAfter("base64,", "")
                        val bytes = Base64.decode(base64, Base64.DEFAULT)
                        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
                    }.getOrNull()
                }
                if (bitmap != null) {
                    Image(
                        bitmap = bitmap,
                        contentDescription = null,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(size)
                            .clip(RoundedCornerShape(8.dp)),
                    )
                } else {
                    Icon(
                        imageVector = fallbackVector,
                        contentDescription = null,
                        tint = resolvedTint,
                        modifier = Modifier.size(20.dp),
                    )
                }
            }
            icon.startsWith("icon:") -> {
                val vector = mapTablerNameToVector(icon.removePrefix("icon:"), fallbackVector)
                Icon(
                    imageVector = vector,
                    contentDescription = null,
                    tint = resolvedTint,
                    modifier = Modifier.size(20.dp),
                )
            }
            else -> {
                Text(
                    text = icon,
                    fontSize = 18.sp,
                )
            }
        }
    }
}

private fun mapTablerNameToVector(name: String, fallback: ImageVector): ImageVector {
    return when (name) {
        "book", "book-2", "notebook", "reading" -> Icons.Outlined.MenuBook
        "droplet", "glass-full" -> Icons.Outlined.WaterDrop
        "run", "walk" -> Icons.Outlined.DirectionsRun
        "barbell" -> Icons.Outlined.FitnessCenter
        "yoga", "stretching", "pray", "om", "peace" -> Icons.Outlined.SelfImprovement
        "heart", "heartbeat" -> Icons.Outlined.FavoriteBorder
        "zzz", "bed", "moon" -> Icons.Outlined.Bedtime
        "coffee", "cup" -> Icons.Outlined.LocalCafe
        "bolt", "flame" -> Icons.Outlined.Bolt
        "shield" -> Icons.Outlined.Shield
        "smoking-no" -> Icons.Outlined.SmokeFree
        "bottle", "glass-off", "beer" -> Icons.Outlined.WineBar
        "pill" -> Icons.Outlined.Medication
        "leaf" -> Icons.Outlined.Eco
        "ban" -> Icons.Outlined.Block
        "device-gamepad-2" -> Icons.Outlined.SportsEsports
        "device-tv" -> Icons.Outlined.Tv
        "shopping-cart" -> Icons.Outlined.ShoppingCart
        "device-mobile" -> Icons.Outlined.PhoneAndroid
        "tools-kitchen-2", "chef-hat" -> Icons.Outlined.Restaurant
        "pizza", "brand-mcdonalds", "brand-taco-bell" -> Icons.Outlined.Fastfood
        "candy", "candy-off", "cake" -> Icons.Outlined.Icecream
        "salt" -> Icons.Outlined.Grain
        "milkshake" -> Icons.Outlined.LocalDrink
        "brand-instagram" -> Icons.Outlined.CameraAlt
        "brand-tiktok" -> Icons.Outlined.MusicNote
        "hourglass" -> Icons.Outlined.HourglassEmpty
        "messages" -> Icons.Outlined.ChatBubbleOutline
        "coin" -> Icons.Outlined.Casino
        "ice-cream" -> Icons.Outlined.Icecream
        else -> fallback
    }
}
