import { FellFromSearch } from "@/services/strava/search"
import { StyleSheet, View } from "react-native"
import TerrainMap from "../fells/TerrainMap"
import { Text } from "../utils/Text"

export function SelectedFellInfo({ fell }: { fell: null | FellFromSearch }) {
  return (
    <View style={styles.container}>
      {fell ? (
        <TerrainMap
          key={fell.id}
          latitude={fell.latitude}
          longitude={fell.longitude}
          name={fell.name}
          elevation={fell.elevation}
          bagged={true}
          latitudeDelta={0.04}
          longitudeDelta={0.04}
        />
      ) : (
        <Text style={styles.noFellText}>No fell selected</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 5,
    marginHorizontal: 20,
  },
  noFellText: {
    fontSize: 20,
    fontWeight: "800",
  },
})
