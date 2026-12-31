import ManualBagButton from "@/components/activities/ManualBagButton"
import BagCard from "@/components/fells/BagCard"
import Classifications from "@/components/fells/Classifications"
import TerrainMap from "@/components/fells/TerrainMap"
import TrigpointInfo from "@/components/fells/TrigpointInfo"
import { showAlert, showError } from "@/components/utils/Alert"
import HeaderBar from "@/components/utils/HeaderBar"
import { Loading } from "@/components/utils/Loading"
import { Text } from "@/components/utils/Text"
import { Visual } from "@/components/utils/Visual"
import { COLOURS } from "@/constants/colours"
import { M_TO_FT } from "@/constants/constants"
import { useApi } from "@/hooks/useApi"
import { useDatabase } from "@/hooks/useDatabase"
import { IGetFellInfo } from "@/services/db/types"
import { getDetailDepth } from "@/services/navigation/detailNavigation"
import { Stack, useLocalSearchParams } from "expo-router"
import React, { useEffect, useState } from "react"
import { ScrollView, StyleSheet, View } from "react-native"

export default function FellDetailsScreen() {
  const { id, detailDepth } = useLocalSearchParams<{
    id: string
    detailDepth?: string | string[]
  }>()
  const fellId = Number(id)
  const currentDetailDepth = getDetailDepth(detailDepth)

  const { request } = useApi()
  const database = useDatabase()
  const [fellInfo, setFellInfo] = useState<IGetFellInfo | undefined | null>(
    null,
  )

  useEffect(() => {
    if (!database || isNaN(fellId)) return

    database.getFellInfo(fellId).then((fellInfo) => {
      setFellInfo(fellInfo)
    })
  }, [database, fellId])

  const handleRemoveBag = async (bagId: number) => {
    const { status, error } = await database.removeBag(bagId, request)
    const updated = await database.getFellInfo(fellId)
    setFellInfo(updated)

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

  if (fellInfo === null) {
    return (
      <Visual title='Loading Fell'>
        <Loading />
      </Visual>
    )
  }

  if (fellInfo === undefined || isNaN(fellId)) {
    return (
      <View style={styles.container}>
        <Text style={{ color: COLOURS.text }}>
          No fell info for fell with ID: {id}
        </Text>
      </View>
    )
  }

  const elevationMeters = fellInfo.elevation
  const elevationFeet = Math.round(elevationMeters * M_TO_FT)

  const isApproximateElevation = Boolean(
    fellInfo.trig &&
    fellInfo.trigs.filter((trig) => trig.approximateElevation).length > 0,
  )

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <HeaderBar text={"Fell Details"} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.fellTitle}>
          {fellInfo.name}
          {fellInfo.trig ? " (Trigpoint)" : ""}
        </Text>

        <Text style={styles.countryText}>{fellInfo.country}</Text>

        <Text style={styles.elevationText}>
          {elevationMeters}m ({elevationFeet} ft){" "}
          {isApproximateElevation ? "*" : ""}
        </Text>

        {isApproximateElevation && (
          <Text style={styles.approxText}>
            Note: The elevation of this trig is approximate
          </Text>
        )}

        <TerrainMap
          latitude={fellInfo.latitude}
          longitude={fellInfo.longitude}
          name={fellInfo.name}
          elevation={fellInfo.elevation}
          bagged={fellInfo.bags.length > 0}
        />

        <TrigpointInfo trigs={fellInfo.trigs} />

        <ManualBagButton
          text={"Bag not shown below, or didn't Strava an activity?"}
          fellId={id}
        />

        <BagCard
          fellInfo={fellInfo}
          fellId={fellId}
          detailDepth={currentDetailDepth}
          removeBag={handleRemoveBag}
        />

        <Classifications fellInfo={fellInfo} />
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
  fellTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLOURS.text,
    marginBottom: 4,
  },
  countryText: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLOURS.textLight,
    marginBottom: 4,
  },
  elevationText: {
    fontSize: 18,
    fontWeight: "600",
    color: COLOURS.textLight,
    marginBottom: 20,
  },
  approxText: {
    fontSize: 10,
    fontWeight: "400",
    color: COLOURS.textLight,
    marginBottom: 20,
  },
  bagText: {
    fontSize: 16,
    paddingBottom: 10,
  },
  bagButton: {
    padding: 10,
  },
})
