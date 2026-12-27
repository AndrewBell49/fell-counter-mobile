import { COLOURS } from "@/constants/colours"
import React from "react"
import { StyleSheet, View } from "react-native"
import MapView, { Marker } from "react-native-maps"

interface TerrainMapProps {
  latitude: number
  longitude: number
  name: string
  elevation: number
  bagged: boolean
  latitudeDelta?: number
  longitudeDelta?: number
}

export default function TerrainMap({
  latitude,
  longitude,
  name,
  elevation,
  bagged,
  latitudeDelta = 0.03,
  longitudeDelta = 0.03,
}: TerrainMapProps) {
  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        mapType='terrain'
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        initialRegion={{
          latitude: latitude,
          longitude: longitude,
          latitudeDelta: latitudeDelta,
          longitudeDelta: longitudeDelta,
        }}>
        <Marker
          coordinate={{
            latitude: latitude,
            longitude: longitude,
          }}
          title={name}
          description={`${elevation}m summit`}
          pinColor={bagged ? "green" : "red"}
        />
      </MapView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    height: 200,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLOURS.border,
    marginBottom: 28,
  },
  map: {
    width: "100%",
    height: "100%",
  },
})
