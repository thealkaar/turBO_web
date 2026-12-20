package com.alkaar.lifeos.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import com.alkaar.lifeos.R

class AlkaarWidgetProvider : AppWidgetProvider() {

    companion object {
        private const val TAG = "AlkaarWidgetProvider"
        const val PREFS_NAME = "AlkaarWidgetPrefs"
        const val KEY_SERVER_URL = "server_url"
        private const val KEY_API_TOKEN = "api_token"
        private const val KEY_TASKS_JSON = "tasks_json"
        private const val KEY_TASKS_COUNT = "tasks_count"
        private const val KEY_HABITS_COUNT = "habits_count"
        private const val KEY_STREAK_COUNT = "streak_count"
        const val ACTION_QUICK_CAPTURE = "com.alkaar.lifeos.QUICK_CAPTURE"
        const val ACTION_REFRESH_WIDGET = "com.alkaar.lifeos.REFRESH_WIDGET"
        const val ACTION_UPDATE_WIDGET_DATA = "com.alkaar.lifeos.UPDATE_WIDGET_DATA"
        const val ACTION_TOGGLE_TASK = "com.alkaar.lifeos.TOGGLE_WIDGET_TASK"
        const val EXTRA_TASKS_COUNT = "tasks_count"
        const val EXTRA_HABITS_COUNT = "habits_count"
        const val EXTRA_STREAK_COUNT = "streak_count"
        const val EXTRA_TASK_ID = "task_id"
        private const val MAX_TASKS = 4
        private val requestExecutor = Executors.newSingleThreadExecutor()
        private val httpClient = OkHttpClient.Builder()
            .connectTimeout(6, TimeUnit.SECONDS)
            .readTimeout(6, TimeUnit.SECONDS)
            .callTimeout(8, TimeUnit.SECONDS)
            .followRedirects(false)
            .build()
        private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

        fun updateWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
            try {
                val views = RemoteViews(context.packageName, R.layout.alkaar_widget_layout)
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val tasksCount = prefs.getInt(KEY_TASKS_COUNT, 0)
                val habitsCount = prefs.getInt(KEY_HABITS_COUNT, 0)
                val streakCount = prefs.getInt(KEY_STREAK_COUNT, 0)
                val tasks = try {
                    JSONArray(prefs.getString(KEY_TASKS_JSON, "[]") ?: "[]")
                } catch (_: Exception) {
                    JSONArray()
                }

                views.setTextViewText(R.id.widget_tasks_count, "$tasksCount tasks")
                views.setTextViewText(R.id.widget_habits_count, "$habitsCount habits")
                views.setTextViewText(R.id.widget_streak_count, "$streakCount streak")

                var visibleTaskCount = 0
                for (index in 0 until MAX_TASKS) {
                    val rowId = taskRowId(index)
                    val checkId = taskCheckId(index)
                    val titleId = taskTitleId(index)
                    if (index < tasks.length()) {
                        val task = tasks.optJSONObject(index)
                        val taskId = task?.optString("id").orEmpty()
                        val title = task?.optString("title").orEmpty()
                        if (task != null && taskId.isNotBlank() && title.isNotBlank()) {
                            views.setViewVisibility(rowId, View.VISIBLE)
                            views.setTextViewText(titleId, title)
                            views.setCompoundButtonChecked(checkId, task.optBoolean("completed", false))

                            val toggleIntent = Intent(context, AlkaarWidgetTaskReceiver::class.java).apply {
                                action = ACTION_TOGGLE_TASK
                                putExtra(EXTRA_TASK_ID, taskId)
                            }
                            val togglePendingIntent = PendingIntent.getBroadcast(
                                context,
                                appWidgetId * 100 + index + 10,
                                toggleIntent,
                                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                            )
                            views.setOnClickPendingIntent(checkId, togglePendingIntent)
                            visibleTaskCount++
                        } else {
                            views.setViewVisibility(rowId, View.GONE)
                        }
                    } else {
                        views.setViewVisibility(rowId, View.GONE)
                    }
                }
                views.setViewVisibility(
                    R.id.widget_no_tasks,
                    if (visibleTaskCount == 0) View.VISIBLE else View.GONE
                )

                val captureIntent = Intent(context, AlkaarWidgetProvider::class.java).apply {
                    action = ACTION_QUICK_CAPTURE
                }
                val capturePendingIntent = PendingIntent.getBroadcast(
                    context,
                    appWidgetId * 10 + 1,
                    captureIntent,
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
                views.setOnClickPendingIntent(R.id.widget_capture_btn, capturePendingIntent)

                val refreshIntent = Intent(context, AlkaarWidgetProvider::class.java).apply {
                    action = ACTION_REFRESH_WIDGET
                }
                val refreshPendingIntent = PendingIntent.getBroadcast(
                    context,
                    appWidgetId * 10 + 2,
                    refreshIntent,
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
                views.setOnClickPendingIntent(R.id.widget_title, refreshPendingIntent)
                views.setOnClickPendingIntent(R.id.widget_subtitle, refreshPendingIntent)

                appWidgetManager.updateAppWidget(appWidgetId, views)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to update widget $appWidgetId", e)
            }
        }

        private fun taskRowId(index: Int): Int = when (index) {
            0 -> R.id.widget_task_row_0
            1 -> R.id.widget_task_row_1
            2 -> R.id.widget_task_row_2
            else -> R.id.widget_task_row_3
        }

        private fun taskCheckId(index: Int): Int = when (index) {
            0 -> R.id.widget_task_check_0
            1 -> R.id.widget_task_check_1
            2 -> R.id.widget_task_check_2
            else -> R.id.widget_task_check_3
        }

        private fun taskTitleId(index: Int): Int = when (index) {
            0 -> R.id.widget_task_title_0
            1 -> R.id.widget_task_title_1
            2 -> R.id.widget_task_title_2
            else -> R.id.widget_task_title_3
        }

        fun updateAllWidgets(context: Context) {
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val componentName = ComponentName(context, AlkaarWidgetProvider::class.java)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(componentName)
            for (appWidgetId in appWidgetIds) {
                updateWidget(context, appWidgetManager, appWidgetId)
            }
        }

        fun handleTaskToggle(
            context: Context,
            taskId: String?,
            pendingResult: BroadcastReceiver.PendingResult
        ) {
            if (taskId.isNullOrBlank()) {
                updateAllWidgets(context)
                pendingResult.finish()
                return
            }

            requestExecutor.execute {
                try {
                    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    val tasks = JSONArray(prefs.getString(KEY_TASKS_JSON, "[]") ?: "[]")
                    var taskIndex = -1
                    var currentCompleted = false
                    for (index in 0 until tasks.length()) {
                        val task = tasks.optJSONObject(index) ?: continue
                        if (task.optString("id") == taskId) {
                            taskIndex = index
                            currentCompleted = task.optBoolean("completed", false)
                            break
                        }
                    }
                    if (taskIndex < 0) return@execute

                    val serverUrl = prefs.getString(KEY_SERVER_URL, null)?.trimEnd('/')
                        ?: return@execute
                    val token = prefs.getString(KEY_API_TOKEN, null)
                        ?.takeIf { it.isNotBlank() } ?: return@execute

                    val newCompleted = !currentCompleted
                    val request = Request.Builder()
                        .url("$serverUrl/api/tasks/${Uri.encode(taskId)}")
                        .header("Authorization", "Bearer $token")
                        .patch(JSONObject().put("completed", newCompleted).toString().toRequestBody(jsonMediaType))
                        .build()
                    httpClient.newCall(request).execute().use { response ->
                        if (response.isSuccessful) {
                            if (prefs.getString(KEY_API_TOKEN, null) == token) {
                                val latestTasks = JSONArray(prefs.getString(KEY_TASKS_JSON, "[]") ?: "[]")
                                for (index in 0 until latestTasks.length()) {
                                    val latestTask = latestTasks.optJSONObject(index) ?: continue
                                    if (latestTask.optString("id") != taskId) continue
                                    val wasCompleted = latestTask.optBoolean("completed", false)
                                    latestTask.put("completed", newCompleted)
                                    val countDelta = when {
                                        wasCompleted == newCompleted -> 0
                                        newCompleted -> -1
                                        else -> 1
                                    }
                                    val updatedTaskCount = (prefs.getInt(KEY_TASKS_COUNT, 0) + countDelta)
                                        .coerceAtLeast(0)
                                    prefs.edit()
                                        .putString(KEY_TASKS_JSON, latestTasks.toString())
                                        .putInt(KEY_TASKS_COUNT, updatedTaskCount)
                                        .apply()
                                    break
                                }
                            }
                        } else {
                            Log.w(TAG, "Task toggle failed with HTTP ${response.code}")
                        }
                    }
                } catch (e: Exception) {
                    Log.w(TAG, "Task toggle failed; keeping the last confirmed state", e)
                } finally {
                    updateAllWidgets(context)
                    pendingResult.finish()
                }
            }
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_QUICK_CAPTURE -> launchQuickCapture(context)
            ACTION_REFRESH_WIDGET -> updateAllWidgets(context)
            ACTION_UPDATE_WIDGET_DATA -> {
                val tasksCount = intent.getIntExtra(EXTRA_TASKS_COUNT, 0)
                val habitsCount = intent.getIntExtra(EXTRA_HABITS_COUNT, 0)
                val streakCount = intent.getIntExtra(EXTRA_STREAK_COUNT, 0)
                updateWidgetData(context, tasksCount, habitsCount, streakCount)
            }
        }
    }

    private fun launchQuickCapture(context: Context) {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
        if (launchIntent != null) {
            launchIntent.action = ACTION_QUICK_CAPTURE
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            context.startActivity(launchIntent)
        }
    }

    fun updateWidgetData(
        context: Context,
        tasksCount: Int,
        habitsCount: Int,
        streakCount: Int,
        tasksJson: String? = null,
        serverUrl: String? = null,
        token: String? = null
    ) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().apply {
            putInt(KEY_TASKS_COUNT, tasksCount.coerceAtLeast(0))
            putInt(KEY_HABITS_COUNT, habitsCount.coerceAtLeast(0))
            putInt(KEY_STREAK_COUNT, streakCount.coerceAtLeast(0))
            if (tasksJson != null) putString(KEY_TASKS_JSON, tasksJson)
            if (!serverUrl.isNullOrBlank()) putString(KEY_SERVER_URL, serverUrl.trimEnd('/'))
            if (token != null) putString(KEY_API_TOKEN, token)
            apply()
        }
        updateAllWidgets(context)
    }
}
