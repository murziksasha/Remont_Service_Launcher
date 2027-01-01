package ua.remontservice.home

import android.app.ActivityManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.drawable.Drawable
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import java.net.Inet4Address
import java.net.NetworkInterface

data class ShelfApp(
    val label: String,
    val packageName: String,
    val leanback: Boolean,
    val removable: Boolean,
    val icon: Drawable,
)

data class SystemSnapshot(
    val ramUsed: Long = 0,
    val ramTotal: Long = 0,
    val diskFree: Long = 0,
    val diskTotal: Long = 0,
    val ip: String = "—",
    val link: String = "—",
)

fun loadApps(context: Context): List<ShelfApp> {
    val pm = context.packageManager
    val seen = linkedMapOf<String, ShelfApp>()
    fun collect(category: String, leanback: Boolean) {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(category)
        for (info in pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)) {
            val activity = info.activityInfo ?: continue
            if (activity.packageName == context.packageName) continue
            if (seen.containsKey(activity.packageName)) continue
            val appInfo = runCatching { pm.getApplicationInfo(activity.packageName, 0) }.getOrNull()
            val removable = appInfo != null && appInfo.flags and ApplicationInfo.FLAG_SYSTEM == 0
            seen[activity.packageName] = ShelfApp(
                label = info.loadLabel(pm).toString(),
                packageName = activity.packageName,
                leanback = leanback,
                removable = removable,
                icon = info.loadIcon(pm),
            )
        }
    }
    collect(Intent.CATEGORY_LEANBACK_LAUNCHER, true)
    collect(Intent.CATEGORY_LAUNCHER, false)
    return seen.values.sortedBy { it.label.lowercase() }
}

fun readSystem(context: Context): SystemSnapshot {
    val memory = ActivityManager.MemoryInfo()
    val manager = context.getSystemService(ActivityManager::class.java)
    manager.getMemoryInfo(memory)
    val stat = StatFs(Environment.getDataDirectory().path)
    return SystemSnapshot(
        ramUsed = (memory.totalMem - memory.availMem).coerceAtLeast(0),
        ramTotal = memory.totalMem,
        diskFree = stat.availableBytes,
        diskTotal = stat.totalBytes,
        ip = localIpv4(),
        link = linkKind(context),
    )
}

fun launchApp(context: Context, packageName: String) {
    val intent = context.packageManager.getLaunchIntentForPackage(packageName) ?: return
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
}

fun openAppInfo(context: Context, packageName: String) {
    val intent = Intent(
        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
        Uri.parse("package:$packageName"),
    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
}

fun requestUninstall(context: Context, packageName: String) {
    val intent = Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
}

fun openStockHome(context: Context) {
    val probe = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val other = context.packageManager.queryIntentActivities(probe, 0)
        .firstOrNull { it.activityInfo.packageName != context.packageName }
        ?: return
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).apply {
        component = ComponentName(other.activityInfo.packageName, other.activityInfo.name)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    context.startActivity(intent)
}

private fun localIpv4(): String {
    return runCatching {
        NetworkInterface.getNetworkInterfaces().toList()
            .flatMap { iface -> iface.inetAddresses.toList() }
            .firstOrNull { address -> !address.isLoopbackAddress && address is Inet4Address }
            ?.hostAddress
    }.getOrNull() ?: "—"
}

private fun linkKind(context: Context): String {
    val manager = context.getSystemService(ConnectivityManager::class.java)
    val network = manager.activeNetwork ?: return "—"
    val caps = manager.getNetworkCapabilities(network) ?: return "—"
    return when {
        caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet"
        caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
        else -> "—"
    }
}
