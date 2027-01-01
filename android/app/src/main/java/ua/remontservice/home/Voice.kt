package ua.remontservice.home

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognitionService
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer

fun speechLocale(lang: Lang): String = when (lang) {
    Lang.UK -> "uk-UA"
    Lang.RU -> "ru-RU"
    Lang.EN -> "en-US"
}

private fun languageChain(lang: Lang): List<String?> = when (lang) {
    Lang.UK -> listOf("uk-UA", "ru-RU", "en-US", null)
    Lang.RU -> listOf("ru-RU", "uk-UA", "en-US", null)
    Lang.EN -> listOf("en-US", "ru-RU", null)
}

fun speechIntent(lang: Lang, prompt: String): Intent {
    return Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, speechLocale(lang))
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, speechLocale(lang))
        putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
        putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
    }
}

fun hasSpeechActivity(context: Context): Boolean {
    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
    val manager = context.packageManager
    if (manager.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY).isNotEmpty()) return true
    return manager.queryIntentActivities(intent, PackageManager.MATCH_ALL).isNotEmpty()
}

private sealed class Ear {
    data object OnDevice : Ear()
    data class Service(val component: ComponentName) : Ear()
}

private fun ears(context: Context): List<Ear> {
    val found = mutableListOf<Ear>()
    if (Build.VERSION.SDK_INT >= 31 && runCatching { SpeechRecognizer.isOnDeviceRecognitionAvailable(context) }.getOrDefault(false)) {
        found.add(Ear.OnDevice)
    }
    val services = context.packageManager.queryIntentServices(Intent(RecognitionService.SERVICE_INTERFACE), PackageManager.MATCH_ALL)
    services.forEach { info ->
        val service = info.serviceInfo ?: return@forEach
        found.add(Ear.Service(ComponentName(service.packageName, service.name)))
    }
    return found.distinctBy { ear ->
        when (ear) {
            Ear.OnDevice -> "device"
            is Ear.Service -> ear.component.flattenToString()
        }
    }.sortedBy { ear ->
        when (ear) {
            Ear.OnDevice -> 1
            is Ear.Service -> if ("google" in ear.component.packageName) 0 else 2
        }
    }
}

fun hasEngine(context: Context): Boolean = ears(context).isNotEmpty()

fun hasAnyEar(context: Context): Boolean = hasSpeechActivity(context) || hasEngine(context)

/**
 * Listens without the system dialog. Used when a box has a recognition service
 * but no activity for [RecognizerIntent], which is common on older and no-Google builds.
 */
class EngineEar(private val context: Context) {
    private val main = Handler(Looper.getMainLooper())
    private var ear: SpeechRecognizer? = null
    private var generation = 0

    fun stop() {
        generation += 1
        ear?.cancel()
        ear?.destroy()
        ear = null
    }

    fun start(lang: Lang, onHeard: (String) -> Unit, onFail: (String) -> Unit) {
        stop()
        val token = generation
        val plan = ears(context)
        if (plan.isEmpty()) {
            onFail("none")
            return
        }
        step(token, plan, 0, languageChain(lang), 0, false, onHeard, onFail)
    }

    private fun step(
        token: Int,
        plan: List<Ear>,
        engine: Int,
        languages: List<String?>,
        language: Int,
        offline: Boolean,
        onHeard: (String) -> Unit,
        onFail: (String) -> Unit,
    ) {
        if (token != generation) return
        if (engine >= plan.size) {
            onFail("none")
            return
        }
        if (language >= languages.size) {
            step(token, plan, engine + 1, languages, 0, false, onHeard, onFail)
            return
        }
        ear?.destroy()
        val next = plan[engine]
        val created = runCatching {
            when (next) {
                Ear.OnDevice ->
                    if (Build.VERSION.SDK_INT >= 31) SpeechRecognizer.createOnDeviceSpeechRecognizer(context) else null
                is Ear.Service -> SpeechRecognizer.createSpeechRecognizer(context, next.component)
            }
        }.getOrNull()
        if (created == null) {
            step(token, plan, engine + 1, languages, 0, false, onHeard, onFail)
            return
        }
        ear = created
        val tag = languages[language]
        created.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) = Unit
            override fun onBeginningOfSpeech() = Unit
            override fun onRmsChanged(rmsdB: Float) = Unit
            override fun onBufferReceived(buffer: ByteArray?) = Unit
            override fun onEndOfSpeech() = Unit
            override fun onEvent(eventType: Int, params: Bundle?) = Unit
            override fun onPartialResults(partialResults: Bundle?) = Unit
            override fun onResults(results: Bundle?) {
                if (token != generation) return
                val said = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull { it.isNotBlank() }?.trim().orEmpty()
                if (said.isNotEmpty()) onHeard(said) else later { step(token, plan, engine, languages, language + 1, false, onHeard, onFail) }
            }

            override fun onError(error: Int) {
                if (token != generation) return
                val languageMiss = error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE
                val network = error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT
                later {
                    when {
                        error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> onFail("blocked")
                        error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> onFail("miss")
                        network && !offline -> step(token, plan, engine, languages, language, true, onHeard, onFail)
                        languageMiss || network -> step(token, plan, engine, languages, language + 1, false, onHeard, onFail)
                        else -> step(token, plan, engine + 1, languages, 0, false, onHeard, onFail)
                    }
                }
            }
        })
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            if (tag != null) {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, tag)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, tag)
            }
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
            putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, offline)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.packageName)
        }
        runCatching { created.startListening(intent) }.onFailure {
            later { step(token, plan, engine + 1, languages, 0, false, onHeard, onFail) }
        }
    }

    private fun later(block: () -> Unit) {
        main.post {
            ear?.cancel()
            ear?.destroy()
            ear = null
            block()
        }
    }
}
