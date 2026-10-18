import { COLOURS } from "@/constants/colours"
import { useState } from "react"
import { View } from "react-native"
import {
  BarChart,
  BarChartOrientation,
  BarChartSelectedBar,
} from "react-native-chart-kit/v2"
import { Loading } from "./Loading"
import { Visual } from "./Visual"

interface BarGraphProps {
  title: string | null
  data: { label: string; count: number }[] | null
  yLabel: string
  orientation?: BarChartOrientation
  selectedIndex?: number | null
  setSelectedIndex?: React.Dispatch<React.SetStateAction<number | null>>
  formatYLabel?: (value: number) => string
  formatXLabel?: (value: any, index: number) => string
}

export function BarGraph({
  title,
  data,
  yLabel,
  orientation = "vertical",
  selectedIndex,
  setSelectedIndex,
  formatYLabel,
  formatXLabel,
}: BarGraphProps) {
  const [chartWidth, setChartWidth] = useState(0)
  const [internalSelectedIndex, setInternalSelectedIndex] = useState<
    number | null
  >(null)

  if (!data) {
    return (
      <Visual title={title}>
        <Loading />
      </Visual>
    )
  }

  const activeIndex =
    selectedIndex !== undefined ? selectedIndex : internalSelectedIndex
  const handleSelectIndex = setSelectedIndex ?? setInternalSelectedIndex

  const selectedBar: BarChartSelectedBar | undefined =
    activeIndex !== null
      ? { dataIndex: activeIndex, seriesKey: "count" }
      : undefined

  return (
    <Visual title={title}>
      <View onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
        {chartWidth > 0 && (
          <BarChart
            data={data}
            xKey='label'
            series={[{ yKey: "count", label: yLabel }]}
            width={chartWidth}
            height={280}
            orientation={orientation}
            scrollable
            visiblePoints={10}
            initialIndex='end'
            showHorizontalGridLines
            barRadius={4}
            formatYLabel={formatYLabel}
            formatXLabel={formatXLabel}
            selectedBar={selectedBar}
            interaction={{
              mode: "tap",
              deselectOnOutsidePress: true,
              onSelect: (event) => {
                handleSelectIndex(event.dataIndex)
              },
              onDeselect: () => {
                handleSelectIndex(null)
              },
            }}
            tooltip
            theme={{
              background: COLOURS.card,
              plotBackground: COLOURS.card,
              text: COLOURS.text,
              mutedText: COLOURS.text,
              series: [COLOURS.graph],
            }}
          />
        )}
      </View>
    </Visual>
  )
}
