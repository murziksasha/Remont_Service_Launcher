package ua.remontservice.home

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

enum class Lang { UK, RU, EN }

data class HomeSettings(
    val lang: Lang = Lang.UK,
    val wallpaper: String = "ribbons",
    val dim: Int = 34,
    val accent: String = "cyan",
    val simple: Boolean = false,
    val favorites: List<String> = emptyList(),
    val wallpaperUri: String? = null,
    val clock: String = "24",
    val seconds: Boolean = false,
    val pad: Boolean = true,
    val dateStyle: String = "long",
    val weekday: String = "long",
    val zone: String = "kyiv",
    val extraZone: String = "off",
    val showClock: Boolean = true,
    val clockScale: String = "normal",
    val clockWeight: String = "regular",
    val overscan: String = "normal",
    val motion: String = "full",
)

private val Context.homeStore by preferencesDataStore(name = "remont_home")

private val langKey = stringPreferencesKey("lang")
private val wallKey = stringPreferencesKey("wallpaper")
private val dimKey = intPreferencesKey("dim")
private val accentKey = stringPreferencesKey("accent")
private val simpleKey = booleanPreferencesKey("simple")
private val favKey = stringPreferencesKey("favorites")
private val uriKey = stringPreferencesKey("wallpaper_uri")
private val clockKey = stringPreferencesKey("clock")
private val secondsKey = booleanPreferencesKey("seconds")
private val padKey = booleanPreferencesKey("hour_pad")
private val dateKey = stringPreferencesKey("date_style")
private val weekdayKey = stringPreferencesKey("weekday")
private val zoneKey = stringPreferencesKey("zone")
private val extraKey = stringPreferencesKey("extra_zone")
private val showClockKey = booleanPreferencesKey("show_clock")
private val scaleKey = stringPreferencesKey("clock_scale")
private val weightKey = stringPreferencesKey("clock_weight")
private val overscanKey = stringPreferencesKey("overscan")
private val motionKey = stringPreferencesKey("motion")

fun Context.homeSettings(): Flow<HomeSettings> = homeStore.data.map { prefs -> prefs.toSettings() }

suspend fun Context.updateHome(block: (HomeSettings) -> HomeSettings) {
    homeStore.edit { prefs ->
        val next = block(prefs.toSettings())
        prefs[langKey] = next.lang.name
        prefs[wallKey] = next.wallpaper
        prefs[dimKey] = next.dim.coerceIn(0, 80)
        prefs[accentKey] = next.accent
        prefs[simpleKey] = next.simple
        prefs[favKey] = next.favorites.joinToString(",")
        prefs[clockKey] = next.clock
        prefs[secondsKey] = next.seconds
        prefs[padKey] = next.pad
        prefs[dateKey] = next.dateStyle
        prefs[weekdayKey] = next.weekday
        prefs[zoneKey] = next.zone
        prefs[extraKey] = next.extraZone
        prefs[showClockKey] = next.showClock
        prefs[scaleKey] = next.clockScale
        prefs[weightKey] = next.clockWeight
        prefs[overscanKey] = next.overscan
        prefs[motionKey] = next.motion
        if (next.wallpaperUri.isNullOrBlank()) prefs.remove(uriKey) else prefs[uriKey] = next.wallpaperUri
    }
}

private fun Preferences.toSettings(): HomeSettings {
    val rawFav = this[favKey].orEmpty()
    return HomeSettings(
        lang = runCatching { Lang.valueOf(this[langKey] ?: Lang.UK.name) }.getOrDefault(Lang.UK),
        wallpaper = this[wallKey] ?: "ribbons",
        dim = this[dimKey] ?: 34,
        accent = this[accentKey] ?: "cyan",
        simple = this[simpleKey] ?: false,
        favorites = rawFav.split(",").map { it.trim() }.filter { it.isNotEmpty() },
        wallpaperUri = this[uriKey],
        clock = this[clockKey] ?: "24",
        seconds = this[secondsKey] ?: false,
        pad = this[padKey] ?: true,
        dateStyle = this[dateKey] ?: "long",
        weekday = this[weekdayKey] ?: "long",
        zone = this[zoneKey] ?: "kyiv",
        extraZone = this[extraKey] ?: "off",
        showClock = this[showClockKey] ?: true,
        clockScale = this[scaleKey] ?: "normal",
        clockWeight = this[weightKey] ?: "regular",
        overscan = this[overscanKey] ?: "normal",
        motion = this[motionKey] ?: "full",
    )
}
