import { COLOURS } from "@/constants/colours"
import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { DonutChart } from "react-native-chart-kit/v2"
import { Loading } from "./Loading"
import { Text } from "./Text"
import { Visual } from "./Visual"

interface PieChartProps {
  title: string
  data: { label: string; count: number }[] | null
  centerLabel: string
  centerLabelSub?: string
  centerIcon?: React.ReactNode
  selectedIndex: number | null
  setSelectedIndex: React.Dispatch<React.SetStateAction<number | null>>
  /** Singular/plural unit for selection popup. Defaults to "bags". */
  unitLabel?: string
  /** Maximum number of legend items to render when collapsed. Defaults to `null` (show all). */
  maxLegendItems?: number | null
  /** Optional extra element rendered below the chart when expanded. */
  expandableContent?: React.ReactNode
  /** Custom label when collapsed. Defaults to "Show More". */
  expandLabel?: string
  /** Custom label when expanded. Defaults to "Show Less". */
  collapseLabel?: string
}

const PALETTE = [
  "#2563EB",
  "#DC2626",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#0891B2",
  "#65A30D",
  "#EA580C",
]

function formatPercentage(percentage: number) {
  if (percentage > 0 && percentage < 0.01) return "<1%"
  return `${Math.round(percentage * 100)}%`
}

export function PieChart({
  title,
  centerLabel,
  centerLabelSub,
  centerIcon,
  data,
  selectedIndex,
  setSelectedIndex,
  unitLabel = "bags",
  maxLegendItems = null,
  expandableContent,
  expandLabel = "Show More",
  collapseLabel = "Show Less",
}: PieChartProps) {
  const [width, setWidth] = useState(0)
  const [isExpanded, setIsExpanded] = useState(false)

  if (!data) {
    return (
      <Visual title={title}>
        <Loading />
      </Visual>
    )
  }

  const totalCount = data.reduce((sum, item) => sum + item.count, 0)

  // Show all items if expanded or if maxLegendItems isn't set
  const legendItems =
    isExpanded || maxLegendItems == null ? data : data.slice(0, maxLegendItems)

  const hasHiddenItems = maxLegendItems != null && data.length > maxLegendItems
  const canExpand = hasHiddenItems || expandableContent != null

  const selectedItem =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < data.length
      ? data[selectedIndex]
      : null

  const formattedUnit = (count: number) => {
    if (count === 1 && unitLabel.endsWith("s")) {
      return unitLabel.slice(0, -1)
    }
    return unitLabel
  }

  // Calculate coordinates to center popup over the selected slice
  let badgeX = width / 2
  let badgeY = width / 2

  if (selectedItem && totalCount > 0 && selectedIndex !== null) {
    let cumulativeCount = 0
    for (let i = 0; i < selectedIndex; i++) {
      cumulativeCount += data[i].count
    }

    const sliceMidpoint = cumulativeCount + selectedItem.count / 2
    const ratio = sliceMidpoint / totalCount

    // Donut chart starts at 12 o'clock (-PI/2) and goes clockwise
    const angle = -Math.PI / 2 + ratio * 2 * Math.PI

    const centerRadius = width / 2
    // Place popup directly over the donut ring arc body (~68% of outer radius)
    const badgeRadius = centerRadius * 0.75

    badgeX = centerRadius + badgeRadius * Math.cos(angle)
    badgeY = centerRadius + badgeRadius * Math.sin(angle)
  }

  return (
    <Visual title={title}>
      <View
        style={styles.chartWrap}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <View style={{ position: "relative", width, height: width }}>
            <DonutChart
              data={data}
              valueKey='count'
              labelKey='label'
              theme={{ background: COLOURS.transparent }}
              colors={PALETTE}
              legend={false}
              centerLabel={() => (
                <View
                  style={{ alignItems: "center", justifyContent: "center" }}>
                  {centerIcon}
                  <Text style={{ fontSize: 20, fontWeight: "800" }}>
                    {centerLabel}
                  </Text>
                  {centerLabelSub ? (
                    <Text style={{ fontSize: 14, fontWeight: "700" }}>
                      {centerLabelSub}
                    </Text>
                  ) : null}
                </View>
              )}
              formatPercentage={formatPercentage}
              selectedIndex={selectedIndex ?? undefined}
              interaction={{
                mode: "tap",
                onSelect: (event) => setSelectedIndex(event.index),
                onDeselect: () => setSelectedIndex(null),
              }}
              sliceSeparator={{ width: 1 }}
              width={width}
              height={width}
            />

            {/* Dynamic Popup positioning around the selected slice */}
            {selectedItem && (
              <View
                style={[
                  styles.popupBadge,
                  {
                    left: badgeX,
                    top: badgeY,
                    transform: [{ translateX: "-50%" }, { translateY: "-50%" }],
                  },
                ]}>
                <View
                  style={[
                    styles.popupIndicator,
                    {
                      backgroundColor: PALETTE[selectedIndex! % PALETTE.length],
                    },
                  ]}
                />
                <Text style={styles.popupText}>
                  {selectedItem.label}: {selectedItem.count}{" "}
                  {formattedUnit(selectedItem.count)}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Custom Interactive Legend */}
        <View style={styles.legendWrap}>
          {legendItems.map((item, index) => {
            const color = PALETTE[index % PALETTE.length]
            const isSelected = index === selectedIndex
            const pct = totalCount > 0 ? item.count / totalCount : 0

            return (
              <Pressable
                key={`${item.label}-${index}`}
                style={[
                  styles.legendItem,
                  isSelected && styles.legendItemSelected,
                ]}
                onPress={() =>
                  setSelectedIndex(selectedIndex === index ? null : index)
                }>
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: isSelected ? "900" : "500",
                  }}>
                  {item.label} {formatPercentage(pct)}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {/* Expand / Collapse Button & Content */}
        {canExpand && (
          <View style={styles.expandSection}>
            <Pressable
              style={styles.expandButton}
              onPress={() => setIsExpanded((prev) => !prev)}>
              <Text style={styles.expandButtonText}>
                {isExpanded ? collapseLabel : expandLabel}
              </Text>
            </Pressable>

            {isExpanded && expandableContent != null && (
              <View style={styles.expandedContent}>{expandableContent}</View>
            )}
          </View>
        )}
      </View>
    </Visual>
  )
}

const styles = StyleSheet.create({
  chartWrap: {
    width: "100%",
  },
  popupBadge: {
    position: "absolute",
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: COLOURS.card,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 5,
  },
  popupIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  popupText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLOURS.text,
  },
  legendWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
    justifyContent: "center",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  legendItemSelected: {
    backgroundColor: COLOURS.graph + "1A",
  },
  legendDot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  expandSection: {
    marginTop: 12,
    alignItems: "center",
    width: "100%",
  },
  expandButton: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: COLOURS.card,
  },
  expandButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLOURS.text,
  },
  expandedContent: {
    marginTop: 12,
    width: "100%",
  },
})
