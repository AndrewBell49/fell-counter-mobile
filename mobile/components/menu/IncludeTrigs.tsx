import { useDatabase } from "@/hooks/useDatabase"
import { DEFAULT_INCLUDE_TRIG } from "@/services/db/sqlite/constants"
import { useEffect, useState } from "react"
import { StyleSheet, View } from "react-native"
import { SliderDouble } from "../utils/SliderDouble"
import { Text } from "../utils/Text"

export default function IncludeTrigs() {
  const database = useDatabase()
  const [includeTrig, setIncludeTrig] = useState<boolean>(true)

  useEffect(() => {
    if (!database) return

    database.getSetting("include_trigs").then((include) => {
      setIncludeTrig((include ?? DEFAULT_INCLUDE_TRIG) === "1")
    })
  }, [database])

  async function handleToggleTrig(include: boolean) {
    setIncludeTrig(include)
    await database.setSettings("include_trigs", include ? "1" : "0")
  }

  return (
    <View style={styles.selectorRow}>
      <Text style={styles.sportText} numberOfLines={1}>
        Include trig points in bag stats?
      </Text>
      <SliderDouble<boolean>
        style={styles.slider}
        options={[
          { label: "Yes", value: true },
          { label: "No", value: false },
        ]}
        value={includeTrig}
        onChange={(value) => handleToggleTrig(value)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  selectorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  sportText: {
    width: "60%",
    textAlign: "center",
    paddingRight: 8,
  },
  slider: {
    width: "30%",
    marginTop: 0,
    alignSelf: "auto",
  },
})
