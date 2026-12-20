package com.alkaar.lifeos.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.Log
import android.widget.RemoteViews
import com.alkaar.lifeos.R

class AlkaarWidgetProvider : AppWidgetProvider() {

    companion object {
        private const val TAG = "AlkaarWidgetProvider"
        const val PREFS_NAME = "AlkaarWidgetPrefs"
        private const val KEY_TASKS_COUNT = "tasks_count"
        private const val KEY_HABITS_COUNT = "habits_count"
        private const val KEY_STREAK_COUNT = "streak_count"
        const val ACTION_QUICK_CAPTURE = "com.alkaar.lifeos.QUICK_CAPTURE"
        const val ACTION_REFRESH_WIDGET = "com.alkaar.lifeos.REFRESH_WIDGET"
        const val ACTION_UPDATE_WIDGET_DATA = "com.alkaar.lifeos.UPDATE_WIDGET_DATA"
        const val EXTRA_TASKS_COUNT = "tasks_count"
        const val EXTRA_HABITS_COUNT = "habits_count"
        const val EXTRA_STREAK_COUNT = "streak_count"

        fun updateWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
            try {
                val views = RemoteViews(context.packageName, R.layout.alkaar_widget_layout)

                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val tasksCount = prefs.getInt(KEY_TASKS_COUNT, 0)
                val habitsCount = prefs.getInt(KEY_HABITS_COUNT, 0)
                val streakCount = prefs.getInt(KEY_STREAK_COUNT, 0)

                views.setTextViewText(R.id.widget_tasks_count, tasksCount.toString())
                views.setTextViewText(R.id.widget_habits_count, habitsCount.toString())
                views.setTextViewText(R.id.widget_streak_count, streakCount.toString())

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

        fun updateAllWidgets(context: Context) {
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val componentName = ComponentName(context, AlkaarWidgetProvider::class.java)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(componentName)
            for (appWidgetId in appWidgetIds) {
                updateWidget(context, appWidgetManager, appWidgetId)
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
            ACTION_QUICK_CAPTURE -> {
                launchQuickCapture(context)
            }
            ACTION_REFRESH_WIDGET -> {
                updateAllWidgets(context)
            }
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

    fun updateWidgetData(context: Context, tasksCount: Int, habitsCount: Int, streakCount: Int) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().apply {
            putInt(KEY_TASKS_COUNT, tasksCount)
            putInt(KEY_HABITS_COUNT, habitsCount)
            putInt(KEY_STREAK_COUNT, streakCount)
            apply()
        }
        updateAllWidgets(context)
    }
}
