# Android Widget Setup for Alkaar

## Overview
This adds a home screen widget for the Alkaar Life OS app that displays up to four tasks, open task/habit/streak counts, and a Quick Capture button.

## Installation

### 1. Install Dependencies
```bash
cd mobile
npm install
```

### 2. Prebuild (Required for Native Code)
```bash
npm run prebuild
```
This generates the `android/` directory with the widget native code.

### 3. Build Development Client
```bash
npx expo run:android
```
Or for a production build:
```bash
npx eas-cli@latest build --platform android --profile preview
```

## Widget Features

### Display
- **Title**: "Alkaar" with brand color
- **Subtitle**: "Your private digital universe"
- **Task list**: Up to four tasks, including completed tasks that can be unchecked again
- **Stats**: Open task, habit, and streak counts
- **Quick Capture button**: Opens the app to quick capture modal

### Interactions
- **Tap title/subtitle**: Refreshes widget data
- **Tap a task checkbox**: Updates completion through the authenticated task API. Failed requests keep the last confirmed state.
- **Tap Quick Capture**: Opens app to Quick Capture modal
- **Long press**: Widget configuration (server URL)

### Data Updates
- Widget data refreshes when the app dashboard is loaded
- Task toggles run in the background without opening the app
- Widget updates automatically every 30 minutes (configurable)
- Manual refresh by tapping widget title

## Configuration

The widget occupies a larger, resizable home-screen area to display all four task rows.

### Layout (`res/layout/alkaar_widget_layout.xml`)
Customizable LinearLayout with:
- Dark theme background (#1A1A1A)
- Gold accent (#E2A856) for branding
- Four task rows with checkboxes
- Material Design button

## Development Build Required

**Important**: For full widget functionality (real-time data updates from React Native), you need a **development build** or **bare workflow** because:

1. Expo managed workflow doesn't support custom native modules
2. The `updateWidgetData` function in `src/api.js` requires a native module (`AlkaarWidgetModule`) to send data to the widget
3. Without a development build, widget data only updates on:
   - App open (via SharedPreferences)
   - Manual refresh (tap widget title)
   - System updates (every 30 min)

### To Enable Widget Updates:
1. Create a development build: `npx expo run:android`
2. The config plugin installs `AlkaarWidgetModule`; the app syncs tasks and its server URL/auth token to app-private widget preferences when loading the dashboard.

The regular app can run in Expo Go, but Expo Go does not include this project's custom Android widget code. Use `npx expo start` and scan its QR code to run the app in Expo Go; use `npx expo run:android` when testing native widget functionality.

## File Structure
```
mobile/
├── plugins/
│   └── withAndroidWidget/
│       ├── index.js                    # Expo config plugin
│       └── android/
│           └── app/src/main/
│               ├── java/com/alkaar/lifeos/widget/
│               │   ├── AlkaarWidgetProvider.kt      # Widget provider
│               │   └── AlkaarWidgetConfigureActivity.kt  # Config activity
│               ├── res/
│               │   ├── xml/alkaar_widget_info.xml   # Widget metadata
│               │   ├── layout/
│               │   │   ├── alkaar_widget_layout.xml  # Widget UI
│               │   │   └── alkaar_widget_configure.xml  # Config UI
│               │   ├── drawable/widget_background.xml  # Background shape
│               │   └── values/alkaar_widget_strings.xml # Widget string resources
├── app.json                          # Updated with plugin
├── package.json
├── src/
│   ├── api.js                        # Syncs task data with the native widget
│   └── App.js                        # Loads dashboard and widget data
└── WIDGET_SETUP.md                   # This file
```

## Testing

1. Install development build on device/emulator
2. Long press home screen → Widgets → Alkaar Life OS
3. Drag widget to home screen
4. Configure server URL if prompted
5. Open app to sync data
6. Tap widget title to refresh

## Troubleshooting

### Widget not appearing
- Ensure `npx expo prebuild` was run
- Check `android/app/src/main/AndroidManifest.xml` has widget receiver
- Rebuild: `npx expo run:android`

### Data not updating
- Open app to trigger sync
- Tap widget title to force refresh
- Check logcat for `AlkaarWidgetProvider` logs

### Quick Capture not working
- Ensure app handles `com.alkaar.lifeos.QUICK_CAPTURE` intent
- Check `App.js` intent listener is registered

## Customization

### Colors
Edit `res/drawable/widget_background.xml` and `res/layout/alkaar_widget_layout.xml`

### Update Frequency
Change `android:updatePeriodMillis` in `alkaar_widget_info.xml` (minimum 30 min)

### Layout
Modify `alkaar_widget_layout.xml` for different widget sizes/layouts

### Add More Stats
1. Add TextViews to layout
2. Update `AlkaarWidgetProvider.updateWidget()` to set values
3. Add SharedPreferences keys for new data
4. Update `updateWidgetData()` in `src/api.js`