const { withAndroidManifest, withDangerousMod, withMainApplication } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withAndroidWidget(config) {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults;

    // Note: BIND_APPWIDGET is a signature/system permission and should not be requested by normal apps.
    if (manifest.manifest['uses-permission']) {
      manifest.manifest['uses-permission'] = manifest.manifest['uses-permission'].filter(
        (p) => p.$?.['android:name'] !== 'android.permission.BIND_APPWIDGET'
      );
    }

    const application = manifest.manifest.application[0];
    const permissions = manifest.manifest['uses-permission'] || [];
    if (!permissions.some((permission) => permission.$?.['android:name'] === 'android.permission.INTERNET')) {
      manifest.manifest['uses-permission'] = [
        ...permissions,
        { $: { 'android:name': 'android.permission.INTERNET' } },
      ];
    }
    if (!application.receiver) {
      application.receiver = [];
    }

    const existingReceiver = application.receiver.find(
      (r) => r.$['android:name'] === 'com.alkaar.lifeos.widget.AlkaarWidgetProvider'
    );

    const receiverDef = {
      $: {
        'android:name': 'com.alkaar.lifeos.widget.AlkaarWidgetProvider',
        'android:exported': 'true',
        'android:label': '@string/widget_name',
      },
      'intent-filter': [
        {
          action: [
            { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
            { $: { 'android:name': 'com.alkaar.lifeos.QUICK_CAPTURE' } },
            { $: { 'android:name': 'com.alkaar.lifeos.REFRESH_WIDGET' } },
            { $: { 'android:name': 'com.alkaar.lifeos.UPDATE_WIDGET_DATA' } },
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
    };

    if (existingReceiver) {
      Object.assign(existingReceiver, receiverDef);
    } else {
      application.receiver.push(receiverDef);
    }

    const taskReceiverName = 'com.alkaar.lifeos.widget.AlkaarWidgetTaskReceiver';
    const existingTaskReceiver = application.receiver.find(
      (r) => r.$['android:name'] === taskReceiverName
    );
    const taskReceiverDef = {
      $: {
        'android:name': taskReceiverName,
        'android:exported': 'false',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'com.alkaar.lifeos.TOGGLE_WIDGET_TASK' } }],
        },
      ],
    };
    if (existingTaskReceiver) {
      Object.assign(existingTaskReceiver, taskReceiverDef);
    } else {
      application.receiver.push(taskReceiverDef);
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
          'android:theme': '@android:style/Theme.DeviceDefault.NoActionBar',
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

  config = withMainApplication(config, (config) => {
    let contents = config.modResults.contents;
    const importLine = 'import com.alkaar.lifeos.widget.AlkaarWidgetPackage';
    if (!contents.includes(importLine)) {
      contents = contents.replace(
        /package\s+[\w.]+\s*\n/,
        (match) => `${match}\n${importLine}\n`
      );
    }

    if (!contents.includes('AlkaarWidgetPackage()')) {
      if (contents.includes('PackageList(this).packages.apply {')) {
        contents = contents.replace(
          'PackageList(this).packages.apply {',
          'PackageList(this).packages.apply {\n              add(AlkaarWidgetPackage())'
        );
      } else if (contents.includes('PackageList(this).packages')) {
        contents = contents.replace(
          'PackageList(this).packages',
          'PackageList(this).packages.apply { add(AlkaarWidgetPackage()) }'
        );
      }
    }

    config.modResults.contents = contents;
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
