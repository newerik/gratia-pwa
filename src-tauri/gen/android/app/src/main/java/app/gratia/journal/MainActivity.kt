package app.gratia.journal

import android.app.ActivityManager
import android.content.ComponentName
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.ColorUtils
import androidx.core.view.WindowCompat

class MainActivity : TauriActivity() {
  @Volatile
  private var pendingIconKey: String? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(AndroidThemeBridge(), "GratiaAndroid")
  }

  override fun onStop() {
    super.onStop()
    if (!isChangingConfigurations) {
      applyPendingAppIcon()
    }
  }

  private fun aliasComponent(suffix: String): ComponentName {
    return ComponentName(
      applicationContext.packageName,
      "${MainActivity::class.java.name}$suffix"
    )
  }

  private fun currentActiveIcon(): String {
    val pm = applicationContext.packageManager
    for ((key, suffix) in ICON_ALIAS_SUFFIXES) {
      val state = pm.getComponentEnabledSetting(aliasComponent(suffix))
      if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
        return key
      }
    }
    return DEFAULT_ICON
  }

  private fun applyPendingAppIcon() {
    val targetKey = pendingIconKey ?: return
    pendingIconKey = null

    val targetSuffix = ICON_ALIAS_SUFFIXES[targetKey] ?: return
    if (currentActiveIcon() == targetKey) {
      return
    }

    val pm = applicationContext.packageManager
    pm.setComponentEnabledSetting(
      aliasComponent(targetSuffix),
      PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
      PackageManager.DONT_KILL_APP
    )

    for ((key, suffix) in ICON_ALIAS_SUFFIXES) {
      if (key == targetKey) continue
      val component = aliasComponent(suffix)
      if (pm.getComponentEnabledSetting(component) != PackageManager.COMPONENT_ENABLED_STATE_DISABLED) {
        pm.setComponentEnabledSetting(
          component,
          PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
          PackageManager.DONT_KILL_APP
        )
      }
    }
  }

  private fun iconMipmapForKey(iconKey: String): Int {
    return when (iconKey) {
      "red" -> R.mipmap.ic_launcher_red
      "orange" -> R.mipmap.ic_launcher_orange
      "yellow" -> R.mipmap.ic_launcher_yellow
      "green" -> R.mipmap.ic_launcher_green
      "blue" -> R.mipmap.ic_launcher_blue
      "indigo" -> R.mipmap.ic_launcher_indigo
      else -> R.mipmap.ic_launcher_violet
    }
  }

  private fun applySystemTheme(iconKey: String, headerColorHex: String, isDarkMode: Boolean) {
    val parsedColor = try {
      Color.parseColor(headerColorHex)
    } catch (_: IllegalArgumentException) {
      Color.parseColor("#9C27B0")
    }
    val opaqueColor = parsedColor or (0xFF shl 24)

    WindowCompat.getInsetsController(window, window.decorView).apply {
      isAppearanceLightStatusBars = ColorUtils.calculateLuminance(opaqueColor) > 0.5
      isAppearanceLightNavigationBars = !isDarkMode
    }

    updateTaskDescription(iconMipmapForKey(iconKey), opaqueColor)
  }

  private fun updateTaskDescription(iconRes: Int, opaqueColor: Int) {
    val label = getString(R.string.app_name)
    try {
      val description = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        ActivityManager.TaskDescription.Builder()
          .setLabel(label)
          .setIcon(iconRes)
          .setPrimaryColor(opaqueColor)
          .build()
      } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        @Suppress("DEPRECATION")
        ActivityManager.TaskDescription(label, iconRes, opaqueColor)
      } else {
        @Suppress("DEPRECATION")
        ActivityManager.TaskDescription(label, null, opaqueColor)
      }
      setTaskDescription(description)
    } catch (_: Exception) {
      try {
        val fallback = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          ActivityManager.TaskDescription.Builder()
            .setLabel(label)
            .setPrimaryColor(opaqueColor)
            .build()
        } else {
          @Suppress("DEPRECATION")
          ActivityManager.TaskDescription(label, null, opaqueColor)
        }
        setTaskDescription(fallback)
      } catch (_: Exception) {
        // Ignore TaskDescription errors on restricted devices
      }
    }
  }

  inner class AndroidThemeBridge {
    @JavascriptInterface
    fun setTheme(iconKey: String, headerColorHex: String, isDarkMode: Boolean) {
      if (!ICON_ALIAS_SUFFIXES.containsKey(iconKey)) {
        return
      }
      pendingIconKey = iconKey
      runOnUiThread {
        applySystemTheme(iconKey, headerColorHex, isDarkMode)
      }
    }
  }

  companion object {
    private const val DEFAULT_ICON = "violet"
    private val ICON_ALIAS_SUFFIXES = mapOf(
      "red" to "Red",
      "orange" to "Orange",
      "yellow" to "Yellow",
      "green" to "Green",
      "blue" to "Blue",
      "indigo" to "Indigo",
      "violet" to "Violet",
    )
  }
}
