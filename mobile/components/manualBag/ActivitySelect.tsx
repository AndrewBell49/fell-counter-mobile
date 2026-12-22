import { ActivityFromSearch } from "@/services/strava/search"
import React from "react"
import { StyleSheet, View } from "react-native"
import { SliderDouble } from "../utils/SliderDouble"
import { Text } from "../utils/Text"
import { ActivitySearch } from "./ActivitySearch"
import { BagDatePicker } from "./BagDatePicker"

interface ActivitySelectProps {
  selectedActivity: ActivityFromSearch | null
  setSelectedActivity: React.Dispatch<
    React.SetStateAction<ActivityFromSearch | null>
  >
  selectedBagDate: number
  setSelectedBagDate: React.Dispatch<React.SetStateAction<number>>
  fromActivity: boolean
  setFromActivity: React.Dispatch<React.SetStateAction<boolean>>
}

export function ActivitySelect({
  selectedActivity,
  setSelectedActivity,
  selectedBagDate,
  setSelectedBagDate,
  fromActivity,
  setFromActivity,
}: ActivitySelectProps) {
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.container}>
        <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
          Was this bag from a Strava activity?
        </Text>
        <SliderDouble<boolean>
          style={styles.slider}
          options={[
            { label: "Yes", value: true },
            { label: "No", value: false },
          ]}
          value={fromActivity}
          onChange={setFromActivity}
        />
      </View>

      {fromActivity ? (
        <>
          <Text>Search for the strava activity:</Text>
          <ActivitySearch
            selectedActivity={selectedActivity}
            setSelectedActivity={setSelectedActivity}
          />
        </>
      ) : (
        <>
          <Text>Select the date you bagged the fell on:</Text>
          <BagDatePicker date={selectedBagDate} setDate={setSelectedBagDate} />
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  label: {
    flexShrink: 1,
  },
  slider: {
    width: 140,
    marginTop: 0,
    alignSelf: "auto",
  },
})
