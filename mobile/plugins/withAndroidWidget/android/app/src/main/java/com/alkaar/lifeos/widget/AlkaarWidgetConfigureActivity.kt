package com.alkaar.lifeos.widget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.Toast
import com.alkaar.lifeos.R

class AlkaarWidgetConfigureActivity : Activity() {

    private var appWidgetId = AppWidgetManager.INVALID_APPWIDGET_ID

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Default to canceled if user backs out before saving.
        setResult(Activity.RESULT_CANCELED)

        val extras = intent?.extras
        if (extras != null) {
            appWidgetId = extras.getInt(
                AppWidgetManager.EXTRA_APPWIDGET_ID,
                AppWidgetManager.INVALID_APPWIDGET_ID
            )
        }

        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        setContentView(R.layout.alkaar_widget_configure)

        val serverUrlEdit = findViewById<EditText>(R.id.configure_server_url)
        val saveButton = findViewById<Button>(R.id.configure_save_btn)

        val prefs = getSharedPreferences(AlkaarWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        serverUrlEdit.setText(prefs.getString(AlkaarWidgetProvider.KEY_SERVER_URL, "http://10.0.2.2:4000"))

        saveButton.setOnClickListener {
            val serverUrl = serverUrlEdit.text.toString().trim()
            if (serverUrl.isNotEmpty()) {
                prefs.edit().putString(AlkaarWidgetProvider.KEY_SERVER_URL, serverUrl.trimEnd('/')).apply()

                // Render the widget immediately after configuration completes.
                val appWidgetManager = AppWidgetManager.getInstance(this)
                AlkaarWidgetProvider.updateWidget(this, appWidgetManager, appWidgetId)

                val resultValue = Intent().apply {
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                }
                setResult(Activity.RESULT_OK, resultValue)

                Toast.makeText(this, "Widget configured", Toast.LENGTH_SHORT).show()
                finish()
            } else {
                Toast.makeText(this, "Please enter server URL", Toast.LENGTH_SHORT).show()
            }
        }
    }
}
