import { ActivitySelect } from "@/components/manualBag/ActivitySelect"
import { FellSelect } from "@/components/manualBag/FellSelect"
import { SelectedFellInfo } from "@/components/manualBag/SelectedFellInfo"
import { showAlert, showError } from "@/components/utils/Alert"
import { Button } from "@/components/utils/Button"
import HeaderBar from "@/components/utils/HeaderBar"
import { Loading } from "@/components/utils/Loading"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { useApi } from "@/hooks/useApi"
import { useDatabase } from "@/hooks/useDatabase"
import { ApiError } from "@/services/errors/apiError"
import { ActivityFromSearch, FellFromSearch } from "@/services/strava/search"
import { Stack, useLocalSearchParams } from "expo-router"
import React, { useEffect, useState } from "react"
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native"

export default function ManualBagScreen() {
  const { request } = useApi()
  const database = useDatabase()

  const { fellId, activityId } = useLocalSearchParams<{
    fellId?: string
    activityId?: string
  }>()

  const [selectedFell, setSelectedFell] = useState<FellFromSearch | null>(null)
  const [selectedActivity, setSelectedActivity] =
    useState<ActivityFromSearch | null>(null)
  const [selectedBagDate, setSelectedBagDate] = useState<number | null>(null)
  const [fromActivity, setFromActivity] = useState(false)
  const canConfirm = Boolean(
    selectedFell && ((fromActivity && selectedActivity) || !fromActivity),
  )
  const [status, setStatus] = useState<"loading" | "error" | "normal">("normal")

  useEffect(() => {
    if (!database) return

    async function prepopulate() {
      try {
        const fellIdNum = Number(fellId)
        if (fellIdNum) {
          const fell = await database.getFellById(fellIdNum)
          if (fell) {
            setSelectedFell({
              id: fell.id,
              name: fell.name,
              country: fell.country,
              elevation: fell.elevation,
              latitude: fell.latitude,
              longitude: fell.longitude,
            })
          }
        }
      } catch (error) {
        console.error(`Failed to prepopulate fell id ${fellId} bag: ${error}`)
      }

      try {
        const activityIdNum = Number(activityId)
        if (activityIdNum) {
          const activity = await database.getActivityById(activityIdNum)
          if (activity) {
            setSelectedActivity({
              id: activity.id,
              name: activity.name,
              description: activity.description || null,
              date: activity.start_date,
            })
            setFromActivity(true)
            setSelectedBagDate(activity.start_date)
          }
        }
      } catch (error) {
        console.error(
          `Failed to prepopulate activity id ${activityId} bag: ${error}`,
        )
      }
    }

    prepopulate()
  }, [database, fellId, activityId])

  function resetForm() {
    setSelectedFell(null)
    setSelectedActivity(null)
    setSelectedBagDate(null)
    setFromActivity(false)
    setStatus("normal")
  }

  async function confirmBag() {
    if (!canConfirm || !database || !selectedFell) return
    setStatus("loading")

    try {
      const { status: syncStatus, error } = await database.addBag(
        {
          fell_id: selectedFell.id,
          activity_id: fromActivity ? selectedActivity!.id : null,
          bag_date: fromActivity ? selectedActivity!.date : selectedBagDate,
          manual: true,
        },
        request,
      )

      if (syncStatus === "SUCCESS") {
        resetForm()
        showAlert({
          title: "Bag Added",
          message: `${selectedFell.name} has been added to your bags.`,
          type: "success",
        })
        return
      }

      if (syncStatus === "RETRY") {
        resetForm()
        // Skip alert if useApi already fired the session-expired alert
        if (error?.kind !== "auth") {
          const message =
            error?.kind === "rate_limit"
              ? "Too many requests right now. Your bag is saved locally and will sync automatically later."
              : error?.kind === "server"
                ? "The server is temporarily unavailable. Your bag is saved locally and will sync automatically later."
                : "You appear to be offline. Your bag is saved locally and will sync when you're back online."

          showAlert({ title: "Saved Offline", message, type: "warning" })
        }
        return
      }

      // syncStatus === "ERROR" (rejected by server)
      setStatus("error")
      showError(
        error?.message ?? "Could not save this bag. Please try again.",
        "Couldn't Add Bag",
      )
    } catch (error) {
      setStatus("error")
      console.error("Failed to add bag:", error)
      if (!(error instanceof ApiError && error.kind === "auth")) {
        showError(
          error instanceof ApiError
            ? error.message
            : "Something went wrong while creating the bag. Please try again.",
          "Couldn't Add Bag",
        )
      }
    }
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <HeaderBar text={"Manual Bag"} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.titleText}>
            Manually add a fell you have climbed
          </Text>
          <FellSelect
            selectedFell={selectedFell}
            setSelectedFell={setSelectedFell}
          />
          <SelectedFellInfo fell={selectedFell} />
          <ActivitySelect
            selectedActivity={selectedActivity}
            setSelectedActivity={setSelectedActivity}
            selectedBagDate={selectedBagDate}
            setSelectedBagDate={setSelectedBagDate}
            fromActivity={fromActivity}
            setFromActivity={setFromActivity}
          />
          <Button text='Confirm' onPress={confirmBag} disabled={!canConfirm} />
          {status == "loading" && (
            <Loading
              message={"Creating bag..."}
              size={25}
              horizontalMessage={true}
            />
          )}
          {status == "error" && (
            <Text>
              Error when creating bag. Please try again or come back later
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLOURS.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: 28,
    padding: 20,
    paddingBottom: 40,
  },
  titleText: {
    fontSize: 22,
  },
})
