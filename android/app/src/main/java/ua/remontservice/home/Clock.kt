package ua.remontservice.home

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

data class ZoneChoice(val id: String, val zone: String?, val uk: String, val ru: String, val en: String)

val CLOCK_ZONES = listOf(
    ZoneChoice("device", null, "Пристрій", "Устройство", "Device"),
    ZoneChoice("kyiv", "Europe/Kyiv", "Київ", "Киев", "Kyiv"),
    ZoneChoice("utc", "UTC", "UTC", "UTC", "UTC"),
    ZoneChoice("london", "Europe/London", "Лондон", "Лондон", "London"),
    ZoneChoice("warsaw", "Europe/Warsaw", "Варшава", "Варшава", "Warsaw"),
    ZoneChoice("berlin", "Europe/Berlin", "Берлін", "Берлин", "Berlin"),
    ZoneChoice("newyork", "America/New_York", "Нью-Йорк", "Нью-Йорк", "New York"),
    ZoneChoice("dubai", "Asia/Dubai", "Дубай", "Дубай", "Dubai"),
    ZoneChoice("tokyo", "Asia/Tokyo", "Токіо", "Токио", "Tokyo"),
)

data class DrawnClock(val time: String, val day: String, val extra: String)

fun zoneIdOf(id: String): ZoneId {
    val named = CLOCK_ZONES.firstOrNull { it.id == id }?.zone
    return if (named == null) ZoneId.systemDefault() else ZoneId.of(named)
}

fun zoneTitle(id: String, lang: Lang): String {
    val row = CLOCK_ZONES.firstOrNull { it.id == id } ?: return id
    return when (lang) {
        Lang.UK -> row.uk
        Lang.RU -> row.ru
        Lang.EN -> row.en
    }
}

fun drawClock(epoch: Long, lang: Lang, settings: HomeSettings): DrawnClock {
    val locale = when (lang) {
        Lang.UK -> Locale.forLanguageTag("uk-UA")
        Lang.RU -> Locale.forLanguageTag("ru-RU")
        Lang.EN -> Locale.UK
    }
    val time = timeOf(epoch, settings.zone, settings, locale)
    val day = dayOf(epoch, settings.zone, settings, locale)
    val extra = if (settings.extraZone == "off" || settings.extraZone == settings.zone) {
        ""
    } else {
        zoneTitle(settings.extraZone, lang) + "  " + timeOf(epoch, settings.extraZone, settings, locale)
    }
    return DrawnClock(time, day, extra)
}

private fun timeOf(epoch: Long, zone: String, settings: HomeSettings, locale: Locale): String {
    val zoned = Instant.ofEpochMilli(epoch).atZone(zoneIdOf(zone))
    var hour = zoned.hour
    val suffix = if (settings.clock == "12") {
        val afternoon = hour >= 12
        hour %= 12
        if (hour == 0) hour = 12
        if (locale.language == "en") {
            if (afternoon) " PM" else " AM"
        } else {
            if (afternoon) " пп" else " дп"
        }
    } else {
        ""
    }
    val hours = if (settings.pad) "%02d".format(hour) else hour.toString()
    val minutes = "%02d".format(zoned.minute)
    val body = if (settings.seconds) "$hours:$minutes:" + "%02d".format(zoned.second) else "$hours:$minutes"
    return body + suffix
}

private fun dayOf(epoch: Long, zone: String, settings: HomeSettings, locale: Locale): String {
    val zoned = Instant.ofEpochMilli(epoch).atZone(zoneIdOf(zone))
    val bits = mutableListOf<String>()
    val weekday = when (settings.weekday) {
        "off" -> null
        "short" -> "EEE"
        else -> "EEEE"
    }
    if (weekday != null) bits += DateTimeFormatter.ofPattern(weekday, locale).format(zoned)
    val date = when (settings.dateStyle) {
        "off" -> null
        "iso" -> "yyyy-MM-dd"
        "num" -> if (locale.language == "en") "MM/dd/yyyy" else "dd.MM.yyyy"
        "short" -> "d MMM"
        else -> "d MMMM"
    }
    if (date != null) bits += DateTimeFormatter.ofPattern(date, locale).format(zoned)
    return bits.joinToString(", ")
}
