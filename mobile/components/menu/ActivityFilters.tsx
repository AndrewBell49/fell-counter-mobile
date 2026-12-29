import { useDatabase } from "@/hooks/useDatabase"
import { IGetAllSportsAndExclude } from "@/services/db/types"
import { useEffect, useState } from "react"
import { StyleSheet, View } from "react-native"
import { Collapsable } from "../utils/Collapsable"
import { SliderDouble } from "../utils/SliderDouble"
import { Text } from "../utils/Text"

interface ActivityChooseProps {
  sport: string
  include: boolean
  onToggle: (include: boolean) => void
}

function ActivityChoose({ sport, include, onToggle }: ActivityChooseProps) {
  return (
    <View style={styles.selectorRow}>
      <SliderDouble<boolean>
        style={styles.slider}
        options={[
          { label: "Yes", value: true },
          { label: "No", value: false },
        ]}
        value={include}
        onChange={onToggle}
      />
      <Text style={styles.sportText} numberOfLines={1}>
        {sport}
      </Text>
    </View>
  )
}

export default function ActivityFilters() {
  const database = useDatabase()
  const [allSports, setAllSports] = useState<IGetAllSportsAndExclude[]>([])

  useEffect(() => {
    if (!database) return

    database.getAllSportsAndExclude().then((sportData) => {
      setAllSports(
        sportData.map((data) => {
          return data
        }),
      )
    })
  }, [database])

  async function handleToggleSport(targetIndex: number, include: boolean) {
    setAllSports((prev) =>
      prev.map((item, i) => (i === targetIndex ? { ...item, include } : item)),
    )
    if (include) {
      await database.deleteExcludeSport(allSports[targetIndex].sport)
    } else {
      await database.insertExcludeSport(allSports[targetIndex].sport)
    }
  }

  if (allSports.length < 2) {
    return null
  }

  return (
    <Collapsable title='Include these sports in bag stats' defaultOpen={true}>
      <View style={[styles.sportColumn, { paddingRight: 3 }]}>
        {allSports.map((sport, index) => (
          <ActivityChoose
            key={sport.sport}
            sport={sport.sport}
            include={sport.include}
            onToggle={(value) => handleToggleSport(index, value)}
          />
        ))}
      </View>
    </Collapsable>
  )
}

const styles = StyleSheet.create({
  sportColumn: {
    flexDirection: "column",
    width: "100%",
  },
  selectorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  sportText: {
    width: "55%",
    textAlign: "left",
    paddingLeft: 8,
  },
  slider: {
    width: "45%",
    marginTop: 0,
    alignSelf: "auto",
  },
})
