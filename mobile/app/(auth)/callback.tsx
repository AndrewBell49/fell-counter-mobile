import * as WebBrowser from "expo-web-browser"
import { ActivityIndicator, View } from "react-native"

// Lets Expo AuthSession deliver Clerk's created_session_id back to useSSO.
// This is safe on Android; unlike dismissAuthSession it does not throw there.
WebBrowser.maybeCompleteAuthSession()

export default function AuthCallbackScreen() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
      }}>
      <ActivityIndicator />
    </View>
  )
}
