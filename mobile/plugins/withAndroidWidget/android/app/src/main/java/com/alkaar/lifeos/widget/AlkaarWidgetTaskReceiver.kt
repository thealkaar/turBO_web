package com.alkaar.lifeos.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlkaarWidgetTaskReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pendingResult = goAsync()
        AlkaarWidgetProvider.handleTaskToggle(
            context,
            intent.getStringExtra(AlkaarWidgetProvider.EXTRA_TASK_ID),
            pendingResult
        )
    }
}
