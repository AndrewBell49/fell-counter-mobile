import { COLOURS } from "@/constants/colours"
import { useUpdateActivitiesContext } from "@/context/UpdateActivitiesContext"
import { ApiError } from "@/services/errors/apiError"
import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { showError } from "../utils/Alert"
import { Loading } from "../utils/Loading"
import { Text } from "../utils/Text"

export default function RefreshData() {
  const [pressed, setPressed] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const { resetDatabase } = useUpdateActivitiesContext()

  async function handleRefresh() {
    if (pressed || refreshing) return
    try {
      setRefreshing(true)
      setPressed(true)
      const success = await resetDatabase()
      if (!success) {
        throw new ApiError(0, "Resetting database was unsuccessful")
      }
    } catch (error) {
      console.log(`Error refreshing data`, error)
      showError(
        "Something went wrong while refreshing your data. Please try again later",
        "Recheck failed",
      )
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <View>
      <Text style={styles.text}>
        Data looking a bit off? Try{" "}
        <Text
          style={[styles.link, pressed && styles.pressedLink]}
          onPress={() => {
            handleRefresh()
          }}>
          refreshing
        </Text>{" "}
        your data.
      </Text>
      {refreshing && (
        <Loading message='Loading data' horizontalMessage={true} size={15} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  text: {
    fontSize: 16,
  },
  link: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLOURS.graph,
    textDecorationLine: "underline",
  },
  pressedLink: {
    color: COLOURS.textLight,
    fontWeight: "600",
  },
})
