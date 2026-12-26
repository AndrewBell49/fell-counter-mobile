import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { useApi } from "@/hooks/useApi"
import { useUpdateActivities } from "@/hooks/useUpdateActivities"
import { ApiError } from "@/services/errors/apiError"
import { SERVER_URL } from "@/services/strava/constants"
import { router } from "expo-router"
import { useState } from "react"
import { Alert, StyleSheet, View } from "react-native"

interface ManualBagButtonProps {
  activityId?: number | string
  onRecheck: () => void
}

export default function RecheckActivityButton({
  activityId,
  onRecheck,
}: ManualBagButtonProps) {
  const { request } = useApi()
  const { updateDatabaseData } = useUpdateActivities()
  const [pressedLink, setPressedLink] = useState(false)
  const [isRechecking, setIsRechecking] = useState(false)

  async function sendRecheckRequest() {
    if (isRechecking || pressedLink) return
    setPressedLink(true)
    setIsRechecking(true)
    try {
      const data = await request<{ success: boolean }>({
        url: `${SERVER_URL}/strava/recheck-activity/${activityId}`,
        options: {
          method: "POST",
        },
      })
      if (!data.success) {
        throw new ApiError(0, "Recheck activity was not successful")
      }
      await updateDatabaseData(true)
      onRecheck()
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while rechecking the activity."

      Alert.alert("Recheck failed", message, [{ text: "OK" }])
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
              params: { activityId: activityId },
            })
          }>
          adding a fell
        </Text>
        , or{" "}
        <Text
          style={[styles.link, pressedLink && styles.pressedLink]}
          onPress={() => sendRecheckRequest()}>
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
