package com.alkaar.lifeos.widget

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AlkaarWidgetModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AlkaarWidgetModule"

    @ReactMethod
    fun updateWidget(
        tasksCount: Int,
        habitsCount: Int,
        streakCount: Int,
        tasksJson: String,
        serverUrl: String,
        token: String
    ) {
        AlkaarWidgetProvider().updateWidgetData(
            reactContext,
            tasksCount,
            habitsCount,
            streakCount,
            tasksJson,
            serverUrl,
            token
        )
    }
}
