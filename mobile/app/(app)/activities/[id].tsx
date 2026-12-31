import ActivityFellsList from "@/components/activities/ActivityFellsList"
import ActivityOverview from "@/components/activities/ActivityOverview"
import ManualBagButton from "@/components/activities/ManualBagButton"
import RecheckActivityButton from "@/components/activities/RecheckActivityButton"
import { showAlert, showError } from "@/components/utils/Alert"
import HeaderBar from "@/components/utils/HeaderBar"
import { Loading } from "@/components/utils/Loading"
import { Text } from "@/components/utils/Text"
import { Visual } from "@/components/utils/Visual"
import { COLOURS } from "@/constants/colours"
import { useApi } from "@/hooks/useApi"
import { useDatabase } from "@/hooks/useDatabase"
import { IGetActivityInfo } from "@/services/db/types"
import { getDetailDepth } from "@/services/navigation/detailNavigation"
import { Stack, useLocalSearchParams } from "expo-router"
import React, { useEffect, useState } from "react"
import { ScrollView, StyleSheet, View } from "react-native"

export default function ActivityDetailsScreen() {
  const { id, detailDepth } = useLocalSearchParams<{
    id: string
    detailDepth?: string | string[]
  }>()
  const activityId = Number(id)
  const currentDetailDepth = getDetailDepth(detailDepth)
  const { request } = useApi()

  const database = useDatabase()
  const [activityInfo, setActivityInfo] = useState<
    IGetActivityInfo | undefined | null
  >(null)
  const [recheck, setRecheck] = useState(0)

  useEffect(() => {
    if (!database || isNaN(activityId)) return

    database.getActivityInfo(activityId).then((info) => {
      setActivityInfo(info)
    })
  }, [database, activityId, recheck])

  const handleRemoveBag = async (bagId: number) => {
    if (!database || !activityInfo) return

    const { status, error } = await database.removeBag(bagId, request)

    setActivityInfo({
      ...activityInfo,
      baggedFells: activityInfo.baggedFells.filter(
        (bag) => bag.bagId !== bagId,
      ),
    })

    if (status === "RETRY" && error?.kind !== "auth") {
      showAlert({
        title: "Removed Locally",
        message:
          error?.kind === "rate_limit"
            ? "Too many requests right now. The removal is saved and will sync later."
            : "You're offline or the server is unavailable. The removal is saved and will sync automatically.",
        type: "warning",
      })
    } else if (status === "ERROR") {
      showError(
        error?.message ?? "Could not remove this bag from the server.",
        "Remove Failed",
      )
    }
  }

  if (activityInfo === null) {
    return (
      <Visual title='Loading Activity'>
        <Loading />
      </Visual>
    )
  }

  if (activityInfo === undefined || isNaN(activityId)) {
    return (
      <View style={styles.container}>
        <Text style={{ color: COLOURS.text }}>
          No activity info for ID: {id}
        </Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <HeaderBar text={"Activity Details"} />

      <ScrollView contentContainerStyle={styles.content}>
        <ActivityOverview activityInfo={activityInfo} />

        <ManualBagButton text={"Bag not picked up below?"} activityId={id} />

        <ActivityFellsList
          baggedFells={activityInfo.baggedFells}
          onRemoveBag={handleRemoveBag}
          activityId={activityInfo.id}
          detailDepth={currentDetailDepth}
        />

        <RecheckActivityButton
          activityId={id}
          onRecheck={() => {
            setRecheck((value) => value + 1)
          }}
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLOURS.background,
  },
  content: {
    padding: 10,
  },
  bagText: {
    fontSize: 18,
    paddingBottom: 10,
  },
  bagButton: {
    padding: 10,
  },
})
