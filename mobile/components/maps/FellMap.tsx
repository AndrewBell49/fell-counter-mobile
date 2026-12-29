import { COLOURS, THEME } from "@/constants/colours"
import { IGetFellLocations } from "@/services/db/types"
import * as Location from "expo-location"
import { useFocusEffect, useRouter } from "expo-router"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { StyleSheet, View } from "react-native"
import MapView, {
  MapMarker,
  Marker,
  PROVIDER_GOOGLE,
  Region,
} from "react-native-maps"
import {
  ClusterIconRenderer,
  ClusterIconSpec,
  getClusterIconKey,
  MAX_CLUSTER_SIZE,
  MIN_CLUSTER_SIZE,
  useClusterIcons,
} from "./ClusterMarker"
import { LocationButton } from "./LocationButton"

interface FellMapProps {
  data: IGetFellLocations[]
}

interface FellCluster {
  id: string
  latitude: number
  longitude: number
  fells: IGetFellLocations[]
  baggedCount: number
  isCluster: boolean
}

const DEFAULT_REGION: Region = {
  latitude: 54.45,
  longitude: -3.1,
  latitudeDelta: 0.35,
  longitudeDelta: 0.35,
}

const CELLS_ACROSS = 4

function lngToMercatorX(lng: number): number {
  return (lng + 180) / 360
}

function latToMercatorY(lat: number): number {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat))
  const rad = (clamped * Math.PI) / 180
  return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2
}

function getGridZoom(
  longitudeDelta: number,
  cellsAcross = CELLS_ACROSS,
  previousZoom?: number,
): number {
  const safeDelta = Math.max(longitudeDelta, 0.0001)
  const rawZoom = Math.max(
    1,
    Math.min(18, Math.log2((cellsAcross * 360) / safeDelta)),
  )

  // Hysteresis prevents flipping back and forth if resting right between zoom steps
  if (previousZoom !== undefined && Math.abs(rawZoom - previousZoom) < 0.65) {
    return previousZoom
  }

  return Math.round(rawZoom)
}

function getClusterSize(count: number): number {
  const MAX_SCALE_COUNT = 100
  const safeCount = Math.max(2, count)
  const scale = Math.min(
    1,
    Math.log(safeCount / 2) / Math.log(MAX_SCALE_COUNT / 2),
  )
  return Math.round(
    MIN_CLUSTER_SIZE + scale * (MAX_CLUSTER_SIZE - MIN_CLUSTER_SIZE),
  )
}

function getBounds(fells: IGetFellLocations[]) {
  let minLat = fells[0].latitude
  let maxLat = fells[0].latitude
  let minLng = fells[0].longitude
  let maxLng = fells[0].longitude

  for (const f of fells) {
    if (f.latitude < minLat) minLat = f.latitude
    if (f.latitude > maxLat) maxLat = f.latitude
    if (f.longitude < minLng) minLng = f.longitude
    if (f.longitude > maxLng) maxLng = f.longitude
  }

  return { minLat, maxLat, minLng, maxLng }
}

function clusterByGrid(
  fells: IGetFellLocations[],
  region: Region,
  zoom: number,
  individualZoomDelta = 0.03,
): FellCluster[] {
  if (fells.length === 0) return []

  const rawMinLat = region.latitude - region.latitudeDelta / 2
  const rawMaxLat = region.latitude + region.latitudeDelta / 2
  const rawMinLng = region.longitude - region.longitudeDelta / 2
  const rawMaxLng = region.longitude + region.longitudeDelta / 2

  if (region.longitudeDelta <= individualZoomDelta) {
    const latPad = region.latitudeDelta * 0.2
    const lngPad = region.longitudeDelta * 0.2

    return fells
      .filter(
        (f) =>
          f.latitude >= rawMinLat - latPad &&
          f.latitude <= rawMaxLat + latPad &&
          f.longitude >= rawMinLng - lngPad &&
          f.longitude <= rawMaxLng + lngPad,
      )
      .slice(0, 100)
      .map((fell) => ({
        id: `fell-${fell.id}`,
        latitude: fell.latitude,
        longitude: fell.longitude,
        fells: [fell],
        baggedCount: fell.bagDates && fell.bagDates.length > 0 ? 1 : 0,
        isCluster: false,
      }))
  }

  const cells = Math.pow(2, zoom)
  const wrapsWorld =
    region.longitudeDelta >= 180 || rawMinLng < -180 || rawMaxLng > 180

  // Note: Mercator Y increases going south, so rawMaxLat gives minRow
  const minRow = Math.floor(latToMercatorY(rawMaxLat) * cells) - 1
  const maxRow = Math.floor(latToMercatorY(rawMinLat) * cells) + 1
  const minCol = Math.floor(lngToMercatorX(rawMinLng) * cells) - 1
  const maxCol = Math.floor(lngToMercatorX(rawMaxLng) * cells) + 1

  const buckets = new Map<string, IGetFellLocations[]>()

  for (const fell of fells) {
    const row = Math.max(
      0,
      Math.min(cells - 1, Math.floor(latToMercatorY(fell.latitude) * cells)),
    )
    const col = Math.max(
      0,
      Math.min(cells - 1, Math.floor(lngToMercatorX(fell.longitude) * cells)),
    )

    if (row < minRow || row > maxRow) continue
    if (!wrapsWorld && (col < minCol || col > maxCol)) continue

    const key = `z${zoom}-${row}-${col}`
    const existing = buckets.get(key)
    if (existing) {
      existing.push(fell)
    } else {
      buckets.set(key, [fell])
    }
  }

  const clusters: FellCluster[] = []
  buckets.forEach((group, key) => {
    let latSum = 0
    let lngSum = 0
    let baggedCount = 0

    for (const f of group) {
      latSum += f.latitude
      lngSum += f.longitude
      if (f.bagDates && f.bagDates.length > 0) baggedCount++
    }

    clusters.push({
      id: group.length === 1 ? `fell-${group[0].id}` : key,
      latitude: latSum / group.length,
      longitude: lngSum / group.length,
      fells: group,
      baggedCount,
      isCluster: group.length > 1,
    })
  })

  return clusters
}

export function FellMap({ data }: FellMapProps) {
  const router = useRouter()
  const mapRef = useRef<MapView>(null)
  const [isMapReady, setIsMapReady] = useState(false)
  const [isLocating, setIsLocating] = useState(false)

  const markerRefs = useRef<Record<string | number, MapMarker | null>>({})
  const [selectedFellId, setSelectedFellId] = useState<string | number | null>(
    null,
  )

  const validData = useMemo(
    () =>
      data.filter(
        (f) =>
          Number.isFinite(f.latitude) &&
          Number.isFinite(f.longitude) &&
          Math.abs(f.latitude) <= 90 &&
          Math.abs(f.longitude) <= 180,
      ),
    [data],
  )

  const dataBounds = useMemo(
    () => (validData.length > 0 ? getBounds(validData) : null),
    [validData],
  )

  const targetRegion: Region = useMemo(() => {
    if (!dataBounds) return DEFAULT_REGION

    return {
      latitude: (dataBounds.minLat + dataBounds.maxLat) / 2,
      longitude: (dataBounds.minLng + dataBounds.maxLng) / 2,
      latitudeDelta: Math.max(
        0.15,
        (dataBounds.maxLat - dataBounds.minLat) * 1.3,
      ),
      longitudeDelta: Math.max(
        0.15,
        (dataBounds.maxLng - dataBounds.minLng) * 1.3,
      ),
    }
  }, [dataBounds])

  const [region, setRegion] = useState<Region>(targetRegion)
  const [gridZoom, setGridZoom] = useState(() =>
    getGridZoom(targetRegion.longitudeDelta),
  )

  // Reset selection and sync clustering region/zoom when classification data changes
  useEffect(() => {
    setSelectedFellId(null)
    markerRefs.current = {}
    setRegion(targetRegion)
    setGridZoom(getGridZoom(targetRegion.longitudeDelta))
  }, [validData, targetRegion])

  // Re-open callout when navigating back from a fell detail screen
  useFocusEffect(
    useCallback(() => {
      if (selectedFellId && markerRefs.current[selectedFellId]) {
        const timer = setTimeout(() => {
          markerRefs.current[selectedFellId]?.showCallout()
        }, 150)

        return () => clearTimeout(timer)
      }
    }, [selectedFellId]),
  )

  // Fit map camera to the newly loaded classification
  useEffect(() => {
    if (!isMapReady || !mapRef.current || validData.length === 0 || !dataBounds)
      return

    if (validData.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: validData[0].latitude,
          longitude: validData[0].longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        },
        400,
      )
      return
    }

    mapRef.current.fitToCoordinates(
      [
        { latitude: dataBounds.minLat, longitude: dataBounds.minLng },
        { latitude: dataBounds.maxLat, longitude: dataBounds.maxLng },
      ],
      {
        edgePadding: { top: 140, right: 50, bottom: 50, left: 50 },
        animated: true,
      },
    )
  }, [validData, dataBounds, isMapReady])

  const { clusters, clusterSpecs } = useMemo(() => {
    const grouped = clusterByGrid(validData, region, gridZoom, 0.03)
    const specs: ClusterIconSpec[] = []

    const enriched = grouped.map((item) => {
      if (!item.isCluster) return { ...item, iconKey: "" }

      const size = getClusterSize(item.fells.length)
      const iconKey = getClusterIconKey(
        item.fells.length,
        item.baggedCount,
        size,
      )
      specs.push({
        key: iconKey,
        count: item.fells.length,
        baggedCount: item.baggedCount,
        size,
      })
      return { ...item, iconKey }
    })

    return { clusters: enriched, clusterSpecs: specs }
  }, [validData, region, gridZoom])

  const { iconUris, pendingSpecs, handleIconReady, handleIconError } =
    useClusterIcons(clusterSpecs)

  const handleCenterUserLocation = async () => {
    if (isLocating) return
    setIsLocating(true)

    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") {
        setIsLocating(false)
        return
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      })

      mapRef.current?.animateToRegion(
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
        1000,
      )
    } catch (error) {
      console.error("Error fetching location:", error)
    } finally {
      setIsLocating(false)
    }
  }

  const handleRegionChangeComplete = useCallback((newRegion: Region) => {
    setRegion(newRegion)
    setGridZoom((prev) =>
      getGridZoom(newRegion.longitudeDelta, CELLS_ACROSS, prev),
    )
  }, [])

  const handleClusterPress = useCallback(
    (clusterFells: IGetFellLocations[]) => {
      if (clusterFells.length === 0 || !mapRef.current) return

      const { minLat, maxLat, minLng, maxLng } = getBounds(clusterFells)

      mapRef.current.fitToCoordinates(
        [
          { latitude: minLat, longitude: minLng },
          { latitude: maxLat, longitude: maxLng },
        ],
        {
          edgePadding: { top: 120, right: 60, bottom: 60, left: 60 },
          animated: true,
        },
      )
    },
    [],
  )

  return (
    <View style={styles.container}>
      {/* Hidden on-screen SVG render layer covered by the shield & MapView */}
      <ClusterIconRenderer
        specs={pendingSpecs}
        onReady={handleIconReady}
        onError={handleIconError}
      />
      <View style={styles.captureShield} pointerEvents='none' />

      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        mapType='terrain'
        style={styles.map}
        userInterfaceStyle={THEME}
        initialRegion={targetRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
        onMapReady={() => setIsMapReady(true)}
        onRegionChangeComplete={handleRegionChangeComplete}>
        {clusters.map((item) => {
          if (item.isCluster) {
            const iconUri = iconUris[item.iconKey]
            if (!iconUri) return null

            return (
              <Marker
                key={`${item.id}-${item.iconKey}`}
                coordinate={{
                  latitude: item.latitude,
                  longitude: item.longitude,
                }}
                anchor={{ x: 0.5, y: 0.5 }}
                image={{ uri: iconUri }}
                tracksViewChanges={false}
                onPress={() => handleClusterPress(item.fells)}
              />
            )
          }

          const fell = item.fells[0]
          const isClimbed = item.baggedCount > 0

          return (
            <Marker
              key={item.id}
              ref={(ref) => {
                if (ref) {
                  markerRefs.current[fell.id] = ref
                } else {
                  delete markerRefs.current[fell.id]
                }
              }}
              coordinate={{
                latitude: fell.latitude,
                longitude: fell.longitude,
              }}
              pinColor={isClimbed ? "green" : "red"}
              title={fell.name}
              description={`${fell.elevation}m`}
              onPress={() => setSelectedFellId(fell.id)}
              onDeselect={() => setSelectedFellId(null)}
              onCalloutPress={() => {
                setSelectedFellId(fell.id)
                router.push({
                  pathname: "/fells/[id]",
                  params: { id: String(fell.id) },
                })
              }}
            />
          )
        })}
      </MapView>

      <LocationButton
        onPress={handleCenterUserLocation}
        disabled={isLocating}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  captureShield: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLOURS.background,
  },
})
