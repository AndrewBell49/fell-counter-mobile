import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { useUpdateActivitiesContext } from "@/context/UpdateActivitiesContext"
import { useApi } from "@/hooks/useApi"
import { ApiError } from "@/services/errors/apiError"
import { SERVER_URL } from "@/services/strava/constants"
import { router } from "expo-router"
import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { showError } from "../utils/Alert"

interface RecheckActivityButtonProps {
  activityId?: number | string
  onRecheck: () => void
}

export default function RecheckActivityButton({
  activityId,
  onRecheck,
}: RecheckActivityButtonProps) {
  const { request } = useApi()
  const { updateDatabaseData } = useUpdateActivitiesContext()
  const [pressedLink, setPressedLink] = useState(false)
  const [isRechecking, setIsRechecking] = useState(false)

  async function sendRecheckRequest() {
    if (isRechecking || pressedLink) return
    setPressedLink(true)
    setIsRechecking(true)

    try {
      const data = await request<{ success: boolean }>({
        url: `${SERVER_URL}/strava/recheck-activity/${activityId}`,
        options: { method: "POST" },
        retries: 1,
      })

      if (!data.success) {
        throw new ApiError(
          500,
          "The server couldn't recheck this activity. Please try again later.",
          "unknown",
        )
      }

      const synced = await updateDatabaseData(true)
      if (!synced) {
        showError(
          "The activity was rechecked on the server, but your local data couldn't be refreshed. Please pull to refresh later.",
          "Sync Failed",
        )
        return
      }

      onRecheck()
    } catch (error) {
      setPressedLink(false)
      setIsRechecking(false)

      if (error instanceof ApiError && error.kind === "auth") return

      const message =
        error instanceof ApiError
          ? error.message
          : "Something went wrong while rechecking the activity. Please try again later."

      showError(message, "Recheck Failed")
    } finally {
      setIsRechecking(false)
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.bagText}>
        Activity data not looking right? Try manually deleting or{" "}
        <Text
          style={styles.link}
          onPress={() =>
            router.push({
              pathname: "/manual-bag",
              params: { activityId },
            })
          }>
          adding a fell
        </Text>
        , or{" "}
        <Text
          style={[styles.link, pressedLink && styles.pressedLink]}
          onPress={sendRecheckRequest}>
          rechecking the activity
        </Text>
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 10,
  },
  bagText: {
    fontSize: 16,
  },
  link: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLOURS.graph,
    textDecorationLine: "underline",
  },
  pressedLink: {
    color: COLOURS.textLight,
    fontWeight: "600",
  },
})
