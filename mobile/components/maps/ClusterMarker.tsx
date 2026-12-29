import { COLOURS } from "@/constants/colours"
import { File, Paths } from "expo-file-system"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { PixelRatio, Platform, StyleSheet, View } from "react-native"
import Svg, { Circle, Text as SvgText } from "react-native-svg"

export const MIN_CLUSTER_SIZE = 38
export const MAX_CLUSTER_SIZE = 58

// Bump if you ever change the visual styling so old disk-cached PNGs aren't reused
const STYLE_VERSION = "v1"

// Shared across mounts for the lifetime of the app session
const sessionIconCache = new Map<string, string>()

export interface ClusterIconSpec {
  key: string
  count: number
  baggedCount: number
  size: number
}

function getProgressColor(ratio: number, lightness = 42): string {
  const safeRatio = Math.max(0, Math.min(1, ratio))
  const hue = Math.round(safeRatio * 120) // 0° = Red, 60° = Yellow, 120° = Green
  return `hsl(${hue}, 85%, ${lightness}%)`
}

function sanitizeToken(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "")
}

export function getClusterIconKey(
  count: number,
  baggedCount: number,
  size: number,
): string {
  const safeSize = Math.min(MAX_CLUSTER_SIZE, Math.max(MIN_CLUSTER_SIZE, size))
  const bg = sanitizeToken(COLOURS.background)
  const sh = sanitizeToken(COLOURS.shadow)
  const scaleTag =
    Platform.OS === "ios"
      ? `@${Math.min(3, Math.max(1, Math.round(PixelRatio.get())))}x`
      : ""
  return `cluster_${STYLE_VERSION}_c${count}_b${baggedCount}_s${safeSize}_${bg}_${sh}${scaleTag}`
}

function savePngToCache(filename: string, base64: string): string {
  const file = new File(Paths.cache, filename)
  if (!file.exists) {
    file.create({ overwrite: true })
    file.write(base64, { encoding: "base64" })
  }
  return file.uri
}

interface ClusterSvgCaptureProps {
  spec: ClusterIconSpec
  onReady: (key: string, uri: string) => void
  onError: (key: string) => void
}

const ClusterSvgCapture = React.memo(
  ({ spec, onReady, onError }: ClusterSvgCaptureProps) => {
    const svgRef = useRef<Svg | null>(null)
    const hasStartedRef = useRef(false)
    const isMountedRef = useRef(true)

    useEffect(() => {
      return () => {
        isMountedRef.current = false
      }
    }, [])

    const safeSize = Math.min(
      MAX_CLUSTER_SIZE,
      Math.max(MIN_CLUSTER_SIZE, spec.size),
    )
    const center = safeSize / 2
    const ratio = spec.count > 0 ? spec.baggedCount / spec.count : 0
    const fillColor = getProgressColor(ratio, 42)

    const strokeWidth = 4
    const paddingBuffer = 2
    const radius = (safeSize - strokeWidth) / 2 - paddingBuffer
    const circumference = 2 * Math.PI * radius
    const strokeDashoffset = circumference * (1 - ratio)
    const fontSize = Math.max(11, Math.round(safeSize * 0.32))

    const handleLayout = useCallback(() => {
      if (hasStartedRef.current) return
      hasStartedRef.current = true

      // Wait two animation frames so Android finishes painting the native SvgView
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!isMountedRef.current || !svgRef.current) return

          svgRef.current.toDataURL((rawBase64: string) => {
            if (!isMountedRef.current) return

            const base64 = rawBase64?.replace(/^data:image\/png;base64,/, "")
            if (!base64) {
              onError(spec.key)
              return
            }

            try {
              const uri = savePngToCache(`${spec.key}.png`, base64)
              onReady(spec.key, uri)
            } catch (err) {
              console.warn("Failed to cache cluster PNG:", err)
              onError(spec.key)
            }
          })
        })
      })
    }, [spec.key, onReady, onError])

    return (
      <View collapsable={false} style={{ width: safeSize, height: safeSize }}>
        <Svg
          ref={svgRef}
          width={safeSize}
          height={safeSize}
          viewBox={`0 0 ${safeSize} ${safeSize}`}
          onLayout={handleLayout}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={COLOURS.shadow}
            strokeWidth={strokeWidth}
            fill='none'
          />

          {ratio > 0 && (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={COLOURS.background}
              strokeWidth={strokeWidth}
              fill='none'
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap='butt'
              origin={`${center}, ${center}`}
              rotation='-90'
            />
          )}

          <Circle
            cx={center}
            cy={center}
            r={radius - strokeWidth / 2 + 0.5}
            fill={fillColor}
          />

          <SvgText
            x={center}
            y={center}
            dy={Math.round(fontSize * 0.35)}
            fill={COLOURS.background}
            fontSize={fontSize}
            fontWeight='900'
            textAnchor='middle'>
            {spec.count}
          </SvgText>
        </Svg>
      </View>
    )
  },
)

export function useClusterIcons(specs: ClusterIconSpec[]) {
  const [iconUris, setIconUris] = useState<Record<string, string>>(() =>
    Object.fromEntries(sessionIconCache),
  )
  const failedKeysRef = useRef<Set<string>>(new Set())

  const pendingSpecs = useMemo(() => {
    const seen = new Set<string>()
    return specs.filter((spec) => {
      if (
        iconUris[spec.key] ||
        failedKeysRef.current.has(spec.key) ||
        seen.has(spec.key)
      ) {
        return false
      }
      seen.add(spec.key)
      return true
    })
  }, [specs, iconUris])

  const handleIconReady = useCallback((key: string, uri: string) => {
    sessionIconCache.set(key, uri)
    setIconUris((prev) => (prev[key] === uri ? prev : { ...prev, [key]: uri }))
  }, [])

  const handleIconError = useCallback((key: string) => {
    failedKeysRef.current.add(key)
  }, [])

  return { iconUris, pendingSpecs, handleIconReady, handleIconError }
}

interface ClusterIconRendererProps {
  specs: ClusterIconSpec[]
  onReady: (key: string, uri: string) => void
  onError: (key: string) => void
}

export function ClusterIconRenderer({
  specs,
  onReady,
  onError,
}: ClusterIconRendererProps) {
  if (specs.length === 0) return null

  return (
    <View style={styles.captureLayer} pointerEvents='none'>
      {specs.map((spec) => (
        <ClusterSvgCapture
          key={spec.key}
          spec={spec}
          onReady={onReady}
          onError={onError}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  captureLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    flexDirection: "row",
    flexWrap: "wrap",
  },
})
