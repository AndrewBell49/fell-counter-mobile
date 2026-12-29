import { ConfigContext, ExpoConfig } from "expo/config"

const IS_DEV = process.env.APP_VARIANT === "development"
const IS_PREVIEW = process.env.APP_VARIANT === "preview"

const getUniqueIdentifier = () => {
  if (IS_DEV) return "com.andrewbell.fellcounter.dev"
  if (IS_PREVIEW) return "com.andrewbell.fellcounter.preview"
  return "com.andrewbell.fellcounter"
}

const getAppName = () => {
  if (IS_DEV) return "FellCounter (Dev)"
  if (IS_PREVIEW) return "FellCounter (Preview)"
  return "FellCounter"
}

const getScheme = () => {
  if (IS_DEV) return "fellcounter-dev"
  if (IS_PREVIEW) return "fellcounter-preview"
  return "fellcounter"
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: config.slug ?? "FellCounter",
  scheme: getScheme(),
  android: {
    ...config.android,
    package: getUniqueIdentifier(),
    adaptiveIcon: IS_DEV
      ? {
          backgroundColor: "#1f2937",
        }
      : config.android?.adaptiveIcon,
  },
  ios: {
    ...config.ios,
    bundleIdentifier: getUniqueIdentifier(),
  },
})
