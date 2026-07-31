const {
  withAppBuildGradle,
  withMainApplication,
} = require('expo/config-plugins');

function withBundledDebugVariant(config) {
  return withAppBuildGradle(config, (androidConfig) => {
    const buildGradle = androidConfig.modResults.contents;
    const bundleCommand = '    bundleCommand = "export:embed"';
    const embeddedVariants = '    debuggableVariants = []';

    if (!buildGradle.includes(embeddedVariants)) {
      if (!buildGradle.includes(bundleCommand)) {
        throw new Error('Unable to configure embedded Android bundle.');
      }
      androidConfig.modResults.contents = buildGradle.replace(
        bundleCommand,
        `${bundleCommand}\n${embeddedVariants}`,
      );
    }

    return androidConfig;
  });
}

function withDeveloperServerDisabled(config) {
  return withMainApplication(config, (androidConfig) => {
    const mainApplication = androidConfig.modResults.contents;
    const hostClosingBlock = `        }
    )
  }

  override fun onCreate()`;
    const standaloneHostClosingBlock = `        },
      useDevSupport = false
    )
  }

  override fun onCreate()`;

    if (!mainApplication.includes('useDevSupport = false')) {
      if (!mainApplication.includes(hostClosingBlock)) {
        throw new Error('Unable to disable Android developer server support.');
      }
      androidConfig.modResults.contents = mainApplication.replace(
        hostClosingBlock,
        standaloneHostClosingBlock,
      );
    }

    return androidConfig;
  });
}

module.exports = function withEmbeddedAndroidBundle(config) {
  config = withBundledDebugVariant(config);
  config = withDeveloperServerDisabled(config);
  return config;
};
