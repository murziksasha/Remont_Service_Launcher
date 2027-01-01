package ua.remontservice.home

import android.app.Activity
import android.Manifest
import android.content.pm.PackageManager
import android.graphics.drawable.Drawable
import android.net.Uri
import android.widget.ImageView
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.Surface
import androidx.tv.material3.Text
import android.speech.RecognizerIntent
import coil.compose.AsyncImage
import java.util.Locale
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private val Night = Color(0xFF070B12)
private val Ink = Color(0xFFF4F7FB)
private val Muted = Color(0xFFB7C0CE)

private fun accentOf(name: String) = when (name) {
    "amber" -> Color(0xFFE2B15A)
    "mint" -> Color(0xFF8FD0A8)
    "rose" -> Color(0xFFE7A0B0)
    else -> Color(0xFF7AD7F0)
}

private fun wallRes(name: String) = when (name) {
    "port" -> R.drawable.wall_port
    "bench" -> R.drawable.wall_bench
    else -> R.drawable.wall_ribbons
}

private fun say(lang: Lang, uk: String, ru: String, en: String) = when (lang) {
    Lang.UK -> uk
    Lang.RU -> ru
    Lang.EN -> en
}

private val LocalReducedMotion = compositionLocalOf { false }

@Composable
private fun focusScale() = ClickableSurfaceDefaults.scale(focusedScale = if (LocalReducedMotion.current) 1f else 1.1f)

@Composable
fun RemontHomeApp() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val settings by context.homeSettings().collectAsState(initial = HomeSettings())
    var apps by remember { mutableStateOf(emptyList<ShelfApp>()) }
    var system by remember { mutableStateOf(SystemSnapshot()) }
    var screen by remember { mutableStateOf("home") }
    var menu by remember { mutableStateOf<ShelfApp?>(null) }
    var now by remember { mutableStateOf(System.currentTimeMillis()) }
    var query by remember { mutableStateOf("") }
    var voiceNote by remember { mutableStateOf("") }

    val speech = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val said = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()?.trim().orEmpty()
        if (result.resultCode == Activity.RESULT_OK && said.isNotEmpty()) {
            query = said
            voiceNote = ""
            screen = "search"
        } else {
            voiceNote = "miss"
            screen = "voice"
        }
    }
    val ear = remember(context) { EngineEar(context) }
    DisposableEffect(ear) { onDispose { ear.stop() } }
    val micPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (!granted) {
            voiceNote = "blocked"
            screen = "voice"
            return@rememberLauncherForActivityResult
        }
        voiceNote = "listen"
        screen = "voice"
        ear.start(
            settings.lang,
            onHeard = { said ->
                query = said
                voiceNote = ""
                screen = "search"
            },
            onFail = { reason -> voiceNote = reason },
        )
    }
    val askVoice = {
        val prompt = say(settings.lang, "Скажіть назву", "Скажите название", "Say an app name")
        val launched = hasSpeechActivity(context) &&
            runCatching { speech.launch(speechIntent(settings.lang, prompt)) }.isSuccess
        if (!launched) {
            if (!hasEngine(context)) {
                voiceNote = "none"
                screen = "voice"
            } else if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                voiceNote = "blocked"
                screen = "voice"
                micPermission.launch(Manifest.permission.RECORD_AUDIO)
            } else {
                voiceNote = "listen"
                screen = "voice"
                ear.start(
                    settings.lang,
                    onHeard = { said ->
                        query = said
                        voiceNote = ""
                        screen = "search"
                    },
                    onFail = { reason -> voiceNote = reason },
                )
            }
        }
    }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        runCatching {
            context.contentResolver.takePersistableUriPermission(uri, android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        scope.launch { context.updateHome { it.copy(wallpaperUri = uri.toString(), wallpaper = "custom") } }
    }

    LaunchedEffect(Unit) {
        apps = loadApps(context)
        system = readSystem(context)
    }
    LaunchedEffect(settings.seconds) {
        while (true) {
            now = System.currentTimeMillis()
            delay(if (settings.seconds) 1000 else 30_000)
        }
    }

    val lang = settings.lang
    val clock = remember(now, lang, settings) { drawClock(now, lang, settings) }
    val favorites = settings.favorites.mapNotNull { id -> apps.find { it.packageName == id } }
    val edge = when (settings.overscan) {
        "tight" -> 12.dp
        "wide" -> 56.dp
        else -> 28.dp
    }
    val clockSize = when (settings.clockScale) {
        "quiet" -> 28.sp
        "hero" -> 64.sp
        else -> 40.sp
    }
    val clockWeight = when (settings.clockWeight) {
        "light" -> FontWeight.Light
        "black" -> FontWeight.Black
        else -> FontWeight.Medium
    }

    CompositionLocalProvider(LocalReducedMotion provides (settings.motion == "less")) {
    Box(Modifier.fillMaxSize().background(Night)) {
        if (!settings.wallpaperUri.isNullOrBlank() && settings.wallpaper == "custom") {
            AsyncImage(
                model = Uri.parse(settings.wallpaperUri),
                contentDescription = null,
                modifier = Modifier.fillMaxSize(),
                contentScale = ContentScale.Crop,
            )
        } else {
            Image(
                painter = painterResource(wallRes(settings.wallpaper)),
                contentDescription = null,
                modifier = Modifier.fillMaxSize(),
                contentScale = ContentScale.Crop,
            )
        }
        Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = settings.dim / 100f)))
        Column(Modifier.fillMaxSize().padding(edge)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Column {
                    Text("REMONT SERVICE", color = Ink, fontSize = 28.sp, fontWeight = FontWeight.ExtraBold)
                    Text(
                        say(lang, "Чорноморськ", "Черноморск", "Chornomorsk") + "  ·  063 556 70 90",
                        color = Muted,
                        fontSize = 14.sp,
                    )
                }
                if (settings.showClock) {
                    Column(horizontalAlignment = Alignment.End) {
                        Text(clock.time, color = Ink, fontSize = clockSize, fontWeight = clockWeight)
                        if (clock.day.isNotBlank()) Text(clock.day, color = Muted, fontSize = 14.sp)
                        if (clock.extra.isNotBlank()) Text(clock.extra, color = Muted, fontSize = 14.sp)
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Pill(say(lang, "Усі застосунки", "Все приложения", "All apps"), settings.accent) { screen = "apps" }
                Pill(say(lang, "Пошук", "Поиск", "Search"), settings.accent) { screen = "search" }
                Pill(say(lang, "Голос", "Голос", "Voice"), settings.accent) { askVoice() }
                Pill(say(lang, "Налаштування", "Настройки", "Settings"), settings.accent) { screen = "settings" }
                Pill(say(lang, "Сервіс", "Сервис", "Service"), settings.accent) { screen = "service" }
                if (screen != "home") {
                    Pill(say(lang, "Назад", "Назад", "Back"), settings.accent) { screen = "home" }
                }
            }
            Spacer(Modifier.height(16.dp))
            when (screen) {
                "apps" -> AppGrid(apps, settings.favorites, settings.accent) { menu = it }
                "search" -> SearchPane(apps, query, settings.favorites, settings.accent, lang, { askVoice() }) { menu = it }
                "voice" -> VoiceNote(lang, voiceNote, settings.accent, { askVoice() }) { screen = "search" }
                "settings" -> SettingsPane(
                    settings = settings,
                    system = system,
                    onChange = { updated -> scope.launch { context.updateHome { _ -> updated } } },
                    onPickWall = { picker.launch(arrayOf("image/*")) },
                    onStock = { openStockHome(context) },
                )
                "service" -> ServicePane(lang)
                else -> HomeRows(
                    simple = settings.simple,
                    favorites = favorites,
                    apps = apps,
                    favoriteIds = settings.favorites,
                    accent = settings.accent,
                    lang = lang,
                    onOpen = { launchApp(context, it.packageName) },
                    onMenu = { menu = it },
                )
            }
        }
        menu?.let { app ->
            AppMenu(
                app = app,
                lang = lang,
                favorite = settings.favorites.contains(app.packageName),
                accent = settings.accent,
                onClose = { menu = null },
                onOpen = {
                    menu = null
                    launchApp(context, app.packageName)
                },
                onFav = {
                    scope.launch {
                        context.updateHome { current ->
                            val next = if (current.favorites.contains(app.packageName)) {
                                current.favorites.filterNot { it == app.packageName }
                            } else {
                                current.favorites + app.packageName
                            }
                            current.copy(favorites = next)
                        }
                    }
                    menu = null
                },
                onLeft = {
                    scope.launch { context.updateHome { it.copy(favorites = move(it.favorites, app.packageName, -1)) } }
                },
                onRight = {
                    scope.launch { context.updateHome { it.copy(favorites = move(it.favorites, app.packageName, 1)) } }
                },
                onInfo = {
                    menu = null
                    openAppInfo(context, app.packageName)
                },
                onDelete = {
                    menu = null
                    if (app.removable) requestUninstall(context, app.packageName)
                },
            )
        }
    }
    }
}

private fun move(ids: List<String>, id: String, dir: Int): List<String> {
    val list = ids.toMutableList()
    val index = list.indexOf(id)
    val next = index + dir
    if (index < 0 || next < 0 || next >= list.size) return ids
    val swap = list[index]
    list[index] = list[next]
    list[next] = swap
    return list
}

@Composable
private fun HomeRows(
    simple: Boolean,
    favorites: List<ShelfApp>,
    apps: List<ShelfApp>,
    favoriteIds: List<String>,
    accent: String,
    lang: Lang,
    onOpen: (ShelfApp) -> Unit,
    onMenu: (ShelfApp) -> Unit,
) {
    Column {
        Text(say(lang, "Обране", "Избранное", "Favorites"), color = Ink, fontSize = 20.sp)
        if (favorites.isEmpty()) {
            Text(
                say(lang, "Утримуйте OK на застосунку, щоб додати його сюди.", "Удерживайте OK на приложении, чтобы добавить его сюда.", "Hold OK on an app to pin it here."),
                color = Muted,
                modifier = Modifier.padding(top = 8.dp),
            )
        } else {
            AppRow(favorites, favoriteIds, accent, onOpen, onMenu)
        }
        if (!simple) {
            Spacer(Modifier.height(12.dp))
            Text(say(lang, "Усі застосунки", "Все приложения", "All apps"), color = Ink, fontSize = 20.sp)
            AppRow(apps, favoriteIds, accent, onOpen, onMenu)
        }
    }
}

@Composable
private fun AppRow(
    apps: List<ShelfApp>,
    favoriteIds: List<String>,
    accent: String,
    onOpen: (ShelfApp) -> Unit,
    onMenu: (ShelfApp) -> Unit,
) {
    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(top = 8.dp)) {
        items(apps, key = { it.packageName }) { app ->
            AppCard(app, favoriteIds.contains(app.packageName), accent, { onOpen(app) }, { onMenu(app) })
        }
    }
}

@Composable
private fun AppGrid(
    apps: List<ShelfApp>,
    favoriteIds: List<String>,
    accent: String,
    onMenu: (ShelfApp) -> Unit,
) {
    val context = LocalContext.current
    LazyVerticalGrid(columns = GridCells.Adaptive(180.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(apps, key = { it.packageName }) { app ->
            AppCard(app, favoriteIds.contains(app.packageName), accent, { launchApp(context, app.packageName) }, { onMenu(app) })
        }
    }
}

@Composable
private fun AppCard(
    app: ShelfApp,
    favorite: Boolean,
    accent: String,
    onOpen: () -> Unit,
    onMenu: () -> Unit,
) {
    Surface(
        onClick = onOpen,
        onLongClick = onMenu,
        scale = focusScale(),
        modifier = Modifier.size(width = 180.dp, height = 104.dp),
        colors = ClickableSurfaceDefaults.colors(
            containerColor = Color(0xFF141820),
            contentColor = Ink,
            focusedContainerColor = Color(0xFF1C2433),
            focusedContentColor = Ink,
            pressedContainerColor = Color(0xFF1C2433),
            pressedContentColor = Ink,
            disabledContainerColor = Color(0xFF141820),
            disabledContentColor = Muted,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(border = BorderStroke(3.dp, accentOf(accent))),
            focusedDisabledBorder = Border.None,
        ),
    ) {
        Row(Modifier.padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            AppIcon(app.icon)
            Spacer(Modifier.width(8.dp))
            Column {
                Text(app.label, maxLines = 2, fontSize = 14.sp)
                if (favorite) Text("★", color = accentOf(accent), fontSize = 12.sp)
            }
        }
    }
}

@Composable
private fun AppIcon(drawable: Drawable) {
    AndroidView(
        modifier = Modifier.size(42.dp),
        factory = { ImageView(it) },
        update = { it.setImageDrawable(drawable) },
    )
}

@Composable
private fun Pill(label: String, accent: String, selected: Boolean = false, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        scale = focusScale(),
        shape = ClickableSurfaceDefaults.shape(shape = RoundedCornerShape(14.dp)),
        colors = ClickableSurfaceDefaults.colors(
            containerColor = Color(0xFF2A3344),
            contentColor = if (selected) accentOf(accent) else Ink,
            focusedContainerColor = Color(0xFF2A3344),
            focusedContentColor = accentOf(accent),
            pressedContainerColor = Color(0xFF2A3344),
            pressedContentColor = accentOf(accent),
            disabledContainerColor = Color(0xFF2A3344),
            disabledContentColor = Muted,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(border = BorderStroke(2.dp, accentOf(accent))),
            focusedDisabledBorder = Border.None,
        ),
    ) {
        Text(label, modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp), fontSize = 15.sp)
    }
}

@Composable
private fun SettingsPane(
    settings: HomeSettings,
    system: SystemSnapshot,
    onChange: (HomeSettings) -> Unit,
    onPickWall: () -> Unit,
    onStock: () -> Unit,
) {
    val lang = settings.lang
    val accent = settings.accent
    Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(say(lang, "Оформлення", "Оформление", "Appearance"), color = Ink, fontSize = 20.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("cyan", "amber", "mint", "rose").forEach { name ->
                Pill(name, accent, selected = settings.accent == name) { onChange(settings.copy(accent = name)) }
            }
        }
        Pill(
            say(lang, "Простий дім", "Простой дом", "Simple home") + ": " + if (settings.simple) say(lang, "увімкнено", "включено", "on") else say(lang, "вимкнено", "выключено", "off"),
            accent,
        ) { onChange(settings.copy(simple = !settings.simple)) }
        Text(say(lang, "Поля екрана", "Поля экрана", "Screen margins"), color = Muted, fontSize = 14.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(
                "tight" to say(lang, "Вузькі", "Узкие", "Tight"),
                "normal" to say(lang, "Звичайні", "Обычные", "Normal"),
                "wide" to say(lang, "Широкі", "Широкие", "Wide"),
            ).forEach { (id, label) ->
                Pill(label, accent, selected = settings.overscan == id) { onChange(settings.copy(overscan = id)) }
            }
        }
        Pill(
            say(lang, "Рух", "Движение", "Motion") + ": " + if (settings.motion == "less") say(lang, "спокійніше", "спокойнее", "reduced") else say(lang, "звичайний", "обычное", "full"),
            accent,
        ) { onChange(settings.copy(motion = if (settings.motion == "less") "full" else "less")) }
        Text(say(lang, "Шпалери", "Обои", "Wallpapers"), color = Ink, fontSize = 20.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("ribbons", "port", "bench").forEach { name ->
                Pill(name, accent, selected = settings.wallpaper == name) { onChange(settings.copy(wallpaper = name, wallpaperUri = null)) }
            }
            Pill(say(lang, "Файл", "Файл", "File"), accent, onClick = onPickWall)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Pill("−", accent) { onChange(settings.copy(dim = (settings.dim - 5).coerceAtLeast(0))) }
            Text(say(lang, "Затемнення", "Затемнение", "Dimming") + " ${settings.dim}%", color = Ink, modifier = Modifier.align(Alignment.CenterVertically))
            Pill("+", accent) { onChange(settings.copy(dim = (settings.dim + 5).coerceAtMost(80))) }
        }
        Text(say(lang, "Годинник · радикально", "Часы · радикально", "Clock · radical"), color = Ink, fontSize = 20.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(
                "quiet" to say(lang, "Тихий", "Тихий", "Quiet"),
                "normal" to say(lang, "Звичайний", "Обычный", "Normal"),
                "hero" to say(lang, "Величезний", "Огромный", "Huge"),
            ).forEach { (id, label) ->
                Pill(label, accent, selected = settings.clockScale == id) { onChange(settings.copy(clockScale = id)) }
            }
            listOf(
                "light" to say(lang, "Тонкий", "Тонкий", "Light"),
                "regular" to say(lang, "Звичайний", "Обычный", "Regular"),
                "black" to say(lang, "Важкий", "Тяжёлый", "Black"),
            ).forEach { (id, label) ->
                Pill(label, accent, selected = settings.clockWeight == id) { onChange(settings.copy(clockWeight = id)) }
            }
        }
        Pill(
            say(lang, "Годинник на домі", "Часы на доме", "Clock on home") + ": " + if (settings.showClock) say(lang, "увімкнено", "включено", "on") else say(lang, "вимкнено", "выключено", "off"),
            accent,
        ) { onChange(settings.copy(showClock = !settings.showClock)) }
        Text(say(lang, "Другий пояс", "Второй пояс", "Second zone"), color = Muted, fontSize = 14.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Pill(say(lang, "Без другого", "Без второго", "None"), accent, selected = settings.extraZone == "off") {
                onChange(settings.copy(extraZone = "off"))
            }
            CLOCK_ZONES.forEach { zone ->
                Pill(zoneTitle(zone.id, lang), accent, selected = settings.extraZone == zone.id) {
                    onChange(settings.copy(extraZone = zone.id))
                }
            }
        }
        Text(say(lang, "Годинник · тонко", "Часы · тонко", "Clock · fine"), color = Ink, fontSize = 20.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Pill(say(lang, "24 години", "24 часа", "24-hour"), accent, selected = settings.clock == "24") { onChange(settings.copy(clock = "24")) }
            Pill(say(lang, "12 годин", "12 часов", "12-hour"), accent, selected = settings.clock == "12") { onChange(settings.copy(clock = "12")) }
            Pill(
                say(lang, "Секунди", "Секунды", "Seconds") + ": " + if (settings.seconds) say(lang, "увімкнено", "включено", "on") else say(lang, "вимкнено", "выключено", "off"),
                accent,
            ) { onChange(settings.copy(seconds = !settings.seconds)) }
            Pill(
                say(lang, "Нуль попереду", "Ноль впереди", "Leading zero") + ": " + if (settings.pad) say(lang, "увімкнено", "включено", "on") else say(lang, "вимкнено", "выключено", "off"),
                accent,
            ) { onChange(settings.copy(pad = !settings.pad)) }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Pill(say(lang, "Без дня", "Без дня", "No weekday"), accent, selected = settings.weekday == "off") { onChange(settings.copy(weekday = "off")) }
            Pill(say(lang, "День коротко", "День коротко", "Weekday short"), accent, selected = settings.weekday == "short") { onChange(settings.copy(weekday = "short")) }
            Pill(say(lang, "День повністю", "День полностью", "Weekday full"), accent, selected = settings.weekday == "long") { onChange(settings.copy(weekday = "long")) }
            Pill(say(lang, "Без дати", "Без даты", "No date"), accent, selected = settings.dateStyle == "off") { onChange(settings.copy(dateStyle = "off")) }
            Pill(say(lang, "Повна дата", "Полная дата", "Full date"), accent, selected = settings.dateStyle == "long") { onChange(settings.copy(dateStyle = "long")) }
            Pill(say(lang, "Коротка", "Короткая", "Short"), accent, selected = settings.dateStyle == "short") { onChange(settings.copy(dateStyle = "short")) }
            Pill(say(lang, "Числами", "Числами", "Numbers"), accent, selected = settings.dateStyle == "num") { onChange(settings.copy(dateStyle = "num")) }
            Pill("ISO", accent, selected = settings.dateStyle == "iso") { onChange(settings.copy(dateStyle = "iso")) }
        }
        Text(say(lang, "Пояс", "Пояс", "Zone"), color = Muted, fontSize = 14.sp)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            CLOCK_ZONES.forEach { zone ->
                Pill(zoneTitle(zone.id, lang), accent, selected = settings.zone == zone.id) { onChange(settings.copy(zone = zone.id)) }
            }
        }
        Text(say(lang, "Мова", "Язык", "Language"), color = Ink, fontSize = 20.sp)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Pill("Українська", settings.accent) { onChange(settings.copy(lang = Lang.UK)) }
            Pill("Русский", settings.accent) { onChange(settings.copy(lang = Lang.RU)) }
            Pill("English", settings.accent) { onChange(settings.copy(lang = Lang.EN)) }
        }
        Text(say(lang, "Система", "Система", "System"), color = Ink, fontSize = 20.sp)
        Text(say(lang, "Пам’ять", "Память", "Memory") + ": ${mb(system.ramUsed)} / ${mb(system.ramTotal)}", color = Muted)
        Text(say(lang, "Накопичувач", "Накопитель", "Storage") + ": ${mb(system.diskFree)} " + say(lang, "вільно", "свободно", "free"), color = Muted)
        Text("IP: ${system.ip} · ${system.link}", color = Muted)
        Pill(say(lang, "Штатний лаунчер", "Штатный лаунчер", "Stock launcher"), settings.accent, onClick = onStock)
    }
}

@Composable
private fun SearchPane(
    apps: List<ShelfApp>,
    query: String,
    favoriteIds: List<String>,
    accent: String,
    lang: Lang,
    onVoice: () -> Unit,
    onMenu: (ShelfApp) -> Unit,
) {
    val context = LocalContext.current
    val shown = if (query.isBlank()) {
        apps
    } else {
        apps.filter { it.label.contains(query, ignoreCase = true) || it.packageName.contains(query, ignoreCase = true) }
    }
    Column(Modifier.weight(1f)) {
        Text(if (query.isBlank()) say(lang, "Пошук", "Поиск", "Search") else query, color = Ink, fontSize = 22.sp)
        Spacer(Modifier.height(8.dp))
        Pill(say(lang, "Слухати", "Слушать", "Listen"), accent, onClick = onVoice)
        Spacer(Modifier.height(8.dp))
        if (shown.isEmpty()) {
            Text(say(lang, "Нічого не знайдено", "Ничего не найдено", "Nothing found"), color = Muted)
        } else {
            LazyVerticalGrid(
                columns = GridCells.Adaptive(180.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.weight(1f),
            ) {
                items(shown, key = { it.packageName }) { app ->
                    AppCard(app, favoriteIds.contains(app.packageName), accent, { launchApp(context, app.packageName) }, { onMenu(app) })
                }
            }
        }
    }
}

@Composable
private fun VoiceNote(lang: Lang, note: String, accent: String, onListen: () -> Unit, onSearch: () -> Unit) {
    val text = when (note) {
        "none" -> say(lang, "На цьому пристрої немає розпізнавання мовлення. На телефоні відкрийте клавіатуру і натисніть її мікрофон.", "На этом устройстве нет распознавания речи. На телефоне откройте клавиатуру и нажмите её микрофон.", "This device has no speech recognizer. On a phone, open the keyboard and tap its microphone.")
        "blocked" -> say(lang, "Немає доступу до мікрофона.", "Нет доступа к микрофону.", "Microphone permission was denied.")
        "listen" -> say(lang, "Слухаю…", "Слушаю…", "Listening…")
        "miss" -> say(lang, "Не почув. Спробуйте ще раз.", "Не расслышал. Попробуйте ещё раз.", "Didn’t catch that. Try again.")
        else -> say(lang, "Скажіть назву. Спершу системне вікно, якщо його немає — будь-який рушій на пристрої.", "Скажите название. Сначала системное окно, если его нет — любой движок на устройстве.", "Say a name. The system dialog is tried first, then any recognizer on the device.")
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(say(lang, "Пошук голосом", "Поиск голосом", "Voice search"), color = Ink, fontSize = 28.sp, fontWeight = FontWeight.SemiBold)
        Text(text, color = Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Pill(say(lang, "Слухати", "Слушать", "Listen"), accent, onClick = onListen)
            Pill(say(lang, "До списку", "К списку", "App list"), accent, onClick = onSearch)
        }
    }
}

@Composable
private fun ServicePane(lang: Lang) {
    Column {
        Text("Remont Service", color = Ink, fontSize = 28.sp, fontWeight = FontWeight.Bold)
        Text(say(lang, "Чорноморськ. Запис за телефоном.", "Черноморск. Запись по телефону.", "Chornomorsk. Book by phone."), color = Muted)
        Spacer(Modifier.height(8.dp))
        Text(say(lang, "Кавомашини", "Кофемашины", "Coffee machines"), color = Ink, fontSize = 18.sp)
        Text(say(lang, "Приставки Xbox, PS4, PS5", "Приставки Xbox, PS4, PS5", "Xbox, PS4, PS5"), color = Ink, fontSize = 18.sp)
        Text(say(lang, "Джойстики", "Джойстики", "Controllers"), color = Ink, fontSize = 18.sp)
        Text("063 556 70 90", color = Ink, fontSize = 32.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun AppMenu(
    app: ShelfApp,
    lang: Lang,
    favorite: Boolean,
    accent: String,
    onClose: () -> Unit,
    onOpen: () -> Unit,
    onFav: () -> Unit,
    onLeft: () -> Unit,
    onRight: () -> Unit,
    onInfo: () -> Unit,
    onDelete: () -> Unit,
) {
    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.45f)), contentAlignment = Alignment.Center) {
        Column(
            Modifier.background(Night).padding(20.dp).width(360.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(app.label, color = Ink, fontSize = 22.sp)
            Text(app.packageName, color = Muted, fontSize = 12.sp)
            Pill(say(lang, "Відкрити", "Открыть", "Open"), accent, onClick = onOpen)
            Pill(
                if (favorite) say(lang, "Прибрати з обраного", "Убрать из избранного", "Remove from favorites")
                else say(lang, "Додати в обране", "Добавить в избранное", "Add to favorites"),
                accent,
                onClick = onFav,
            )
            if (favorite) {
                Pill(say(lang, "Ліворуч", "Влево", "Left"), accent, onClick = onLeft)
                Pill(say(lang, "Праворуч", "Вправо", "Right"), accent, onClick = onRight)
            }
            Pill(say(lang, "Про застосунок", "О приложении", "App info"), accent, onClick = onInfo)
            if (app.removable) Pill(say(lang, "Видалити", "Удалить", "Uninstall"), accent, onClick = onDelete)
            Pill(say(lang, "Закрити", "Закрыть", "Close"), accent, onClick = onClose)
        }
    }
}

private fun mb(bytes: Long): String {
    val value = bytes / (1024.0 * 1024.0)
    return if (value >= 1024) String.format(Locale.US, "%.1f GB", value / 1024.0) else String.format(Locale.US, "%.0f MB", value)
}
