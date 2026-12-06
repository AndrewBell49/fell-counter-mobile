import { useAuth, useSSO } from "@clerk/expo"
import * as AuthSession from "expo-auth-session"
import { Redirect } from "expo-router"
import { useState } from "react"
import { Button, Text, View } from "react-native"

export default function SignInScreen() {
  const { isSignedIn } = useAuth()
  const { startSSOFlow } = useSSO()
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  async function handleLogin() {
    if (isLoading) return
    setIsLoading(true)
    setError("")
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_custom_strava" as never,
        redirectUrl: AuthSession.makeRedirectUri({
          scheme: "fellcounter",
          path: "callback",
        }),
      })
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId })
      } else {
        setError("Strava sign-in was not completed")
      }
    } catch (err) {
      console.error(err)
      setError("Login failed")
    } finally {
      setIsLoading(false)
    }
  }

  if (isSignedIn) return <Redirect href={"/"} />

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      {error && <Text>Error: {error}</Text>}
      <Button
        title={isLoading ? "Opening Strava…" : "Login with Strava"}
        onPress={handleLogin}
        disabled={isLoading}
      />
    </View>
  )
}
