import { useDatabase } from "@/hooks/useDatabase"
import { IGetBaggingActivities } from "@/services/db/types"
import React, { useEffect, useState } from "react"
import { View, ViewStyle } from "react-native"
import { ActivityCard } from "../activities/ActivityCard"
import { List } from "../utils/List"
import { Loading } from "../utils/Loading"
import { Slider } from "../utils/Slider"
import { Visual } from "../utils/Visual"

const MIN_BAGGING_ACTIVITIES = 3
const MAX_BAGGING_ACTIVITIES = 20

interface BaggingActivitiesProps {
  style?: ViewStyle
  sliderStyle?: ViewStyle
}

export function BaggingActivities({
  style,
  sliderStyle,
}: BaggingActivitiesProps) {
  const database = useDatabase()
  const [nActivities, setNActivities] = useState(5)
  const [baggingActivities, setBaggingActivities] = useState<
    IGetBaggingActivities[] | null
  >(null)

  const title = `Highest bagging activities (${nActivities})`

  useEffect(() => {
    if (!database) return

    database.getBaggingActivities(MAX_BAGGING_ACTIVITIES).then((data) => {
      setBaggingActivities(data)
    })
  }, [database])

  if (!baggingActivities) {
    return (
      <View style={style}>
        <Visual title={title}>
          <Loading />
        </Visual>
      </View>
    )
  }

  // Pre-calculate ranks handling ties across the list
  let currentRank = 1
  const rankedActivities = baggingActivities.map((activity, index, array) => {
    if (index > 0 && activity.bags < array[index - 1].bags) {
      currentRank = index + 1
    }

    const isTied =
      (index > 0 && activity.bags === array[index - 1].bags) ||
      (index < array.length - 1 && activity.bags === array[index + 1].bags)

    return {
      activity,
      rank: currentRank,
      isTied,
    }
  })

  // Standalone slider component directly below the title
  const sliderControl = (
    <Slider
      key='bagging-activities-slider'
      style={sliderStyle}
      minimumValue={MIN_BAGGING_ACTIVITIES}
      maximumValue={MAX_BAGGING_ACTIVITIES}
      step={1}
      value={nActivities}
      onValueChange={setNActivities}
    />
  )

  const activityCards = rankedActivities
    .slice(0, nActivities)
    .map(({ activity, rank, isTied }) => {
      const hasElevation = activity.elevation != null
      const hasDistance = activity.distance != null

      const parts: string[] = []
      if (hasElevation) parts.push(`${activity.elevation}m`)
      if (hasDistance) parts.push(`${(activity.distance / 1000).toFixed(1)} km`)

      const lowerText =
        parts.length > 0 ? parts.join(" · ") : "No distance or elevation data"

      const lowerIcon =
        hasDistance && !hasElevation
          ? "navigate-outline"
          : "trending-up-outline"

      return (
        <ActivityCard
          activityName={activity.name}
          activityId={activity.id}
          rank={rank}
          isTied={isTied}
          mainIcon='triangle'
          mainText={`${activity.bags} bags`}
          lowerIcon={lowerIcon}
          lowerText={lowerText}
          key={activity.id}
        />
      )
    })

  const components = [sliderControl, ...activityCards]

  return (
    <View style={style}>
      <List title={title} components={components} />
    </View>
  )
}
