package com.habiting.app.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.habiting.app.ui.theme.LocalHabitingColors

@Composable
fun SignInScreen(
    baseUrl: String,
    errorMessage: String?,
    onBaseUrlChange: (String) -> Unit,
) {
    val colors = LocalHabitingColors.current
    val context = LocalContext.current
    var showServerField by remember { mutableStateOf(false) }
    var serverInput by remember(baseUrl) { mutableStateOf(baseUrl) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.background)
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            color = colors.surface,
            border = BorderStroke(1.dp, colors.border),
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Icon(
                    imageVector = Icons.Outlined.CheckCircle,
                    contentDescription = null,
                    tint = colors.primary,
                    modifier = Modifier.size(36.dp),
                )
                Text(
                    text = "habiting",
                    fontSize = 28.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = colors.foreground,
                )
                Text(
                    text = "Daily habits and quit tracking with proportional progress. Sign in with Google to sync your tracker.",
                    fontSize = 15.sp,
                    lineHeight = 22.sp,
                    color = colors.foregroundMuted,
                )

                if (!errorMessage.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = colors.dangerTint,
                        border = BorderStroke(1.dp, colors.danger.copy(alpha = 0.4f)),
                    ) {
                        Text(
                            text = errorMessage,
                            color = colors.danger,
                            fontSize = 14.sp,
                            modifier = Modifier.padding(12.dp),
                        )
                    }
                }

                Button(
                    onClick = {
                        val targetBase = serverInput.trim().trimEnd('/').ifBlank { baseUrl }
                        if (targetBase != baseUrl) {
                            onBaseUrlChange(targetBase)
                        }
                        val authUri = Uri.parse("$targetBase/api/mobile/auth")
                        try {
                            val customTabs = CustomTabsIntent.Builder().build()
                            customTabs.launchUrl(context, authUri)
                        } catch (_: Exception) {
                            context.startActivity(Intent(Intent.ACTION_VIEW, authUri))
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(8.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = colors.primary,
                        contentColor = colors.onPrimary,
                    ),
                ) {
                    Text(
                        text = "Sign in with Google",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Medium,
                    )
                }

                TextButton(
                    onClick = { showServerField = !showServerField },
                    modifier = Modifier.align(Alignment.Start),
                ) {
                    Text(
                        text = if (showServerField) "Hide server URL" else "Server URL",
                        color = colors.foregroundMuted,
                        fontSize = 13.sp,
                    )
                }

                if (showServerField) {
                    OutlinedTextField(
                        value = serverInput,
                        onValueChange = { serverInput = it },
                        label = { Text("Backend URL") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
        }
        Spacer(modifier = Modifier.height(16.dp))
    }
}
