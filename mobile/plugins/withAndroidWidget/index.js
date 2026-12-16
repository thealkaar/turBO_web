const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withAndroidWidget(config) {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults;

    if (!manifest.manifest['uses-permission']) {
      manifest.manifest['uses-permission'] = [];
    }

    const hasWidgetPermission = manifest.manifest['uses-permission'].some(
      (p) => p.$['android:name'] === 'android.permission.BIND_APPWIDGET'
    );

    if (!hasWidgetPermission) {
      manifest.manifest['uses-permission'].push({
        $: {
          'android:name': 'android.permission.BIND_APPWIDGET',
        },
      });
    }

    const application = manifest.manifest.application[0];
    if (!application.receiver) {
      application.receiver = [];
    }

    const hasWidgetReceiver = application.receiver.some(
      (r) => r.$['android:name'] === 'com.alkaar.lifeos.widget.AlkaarWidgetProvider'
    );

    if (!hasWidgetReceiver) {
      application.receiver.push({
        $: {
          'android:name': 'com.alkaar.lifeos.widget.AlkaarWidgetProvider',
          'android:exported': 'true',
          'android:label': '@string/widget_name',
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name': 'android.appwidget.action.APPWIDGET_UPDATE',
                },
              },
            ],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/alkaar_widget_info',
            },
          },
        ],
      });
    }

    if (!application.activity) {
      application.activity = [];
    }

    const hasConfigureActivity = application.activity.some(
      (a) => a.$['android:name'] === 'com.alkaar.lifeos.widget.AlkaarWidgetConfigureActivity'
    );

    if (!hasConfigureActivity) {
      application.activity.push({
        $: {
          'android:name': 'com.alkaar.lifeos.widget.AlkaarWidgetConfigureActivity',
          'android:exported': 'true',
          'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name': 'android.appwidget.action.APPWIDGET_CONFIGURE',
                },
              },
            ],
          },
        ],
      });
    }

    return config;
  });

  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const pluginDir = path.join(__dirname, 'android');
      const androidDir = path.join(projectRoot, 'android');

      if (!fs.existsSync(androidDir)) {
        return config;
      }

      const srcDir = path.join(androidDir, 'app', 'src', 'main');
      
      const dirsToCopy = [
        { src: path.join(pluginDir, 'app', 'src', 'main', 'java'), dest: path.join(srcDir, 'java') },
        { src: path.join(pluginDir, 'app', 'src', 'main', 'res'), dest: path.join(srcDir, 'res') },
      ];

      for (const { src, dest } of dirsToCopy) {
        if (fs.existsSync(src)) {
          copyDir(src, dest);
        }
      }

      return config;
    },
  ]);

  return config;
}

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

module.exports = withAndroidWidget;