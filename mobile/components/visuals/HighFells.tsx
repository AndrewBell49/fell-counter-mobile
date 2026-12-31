import { M_TO_FT } from "@/constants/constants"
import { useDatabase } from "@/hooks/useDatabase"
import { IGetHighFells } from "@/services/db/types"
import React, { useEffect, useState } from "react"
import { View, ViewStyle } from "react-native"
import { FellCard } from "../fells/FellCard"
import { List } from "../utils/List"
import { Loading } from "../utils/Loading"
import { Slider } from "../utils/Slider"
import { Visual } from "../utils/Visual"

const MIN_HIGH_FELLS = 3
const MAX_HIGH_FELLS = 20

interface HighFellsProps {
  style?: ViewStyle
  sliderStyle?: ViewStyle
}

export function HighFells({ style, sliderStyle }: HighFellsProps) {
  const database = useDatabase()
  const [nFells, setNFells] = useState(5)
  const [highFells, setHighFells] = useState<IGetHighFells[] | null>(null)

  const title = `Highest fells (${nFells})`

  useEffect(() => {
    if (!database) return

    database.getHighFells(MAX_HIGH_FELLS).then((data) => {
      setHighFells(data)
    })
  }, [database])

  if (!highFells) {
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
  const rankedFells = highFells.map((fell, index, array) => {
    if (index > 0 && fell.elevation < array[index - 1].elevation) {
      currentRank = index + 1
    }

    const isTied =
      (index > 0 && fell.elevation === array[index - 1].elevation) ||
      (index < array.length - 1 &&
        fell.elevation === array[index + 1].elevation)

    return {
      fell,
      rank: currentRank,
      isTied,
    }
  })

  // Standalone slider component directly below the title
  const sliderControl = (
    <Slider
      key='high-fells-slider'
      style={sliderStyle}
      minimumValue={MIN_HIGH_FELLS}
      maximumValue={MAX_HIGH_FELLS}
      step={1}
      value={nFells}
      onValueChange={setNFells}
    />
  )

  const fellCards = rankedFells
    .slice(0, nFells)
    .map(({ fell, rank, isTied }) => (
      <FellCard
        fellName={fell.name}
        fellId={fell.id}
        rank={rank}
        isTied={isTied}
        mainIcon='trending-up-outline'
        mainText={`${fell.elevation} m`}
        mainSubText={`${Math.round(fell.elevation * M_TO_FT)} ft`}
        lowerIcon='triangle'
        lowerText={`${fell.country} - Bagged ${fell.count} ${fell.count === 1 ? "time" : "times"}`}
        key={fell.id}
      />
    ))

  const components = [sliderControl, ...fellCards]

  return (
    <View style={style}>
      <List title={title} components={components} />
    </View>
  )
}
