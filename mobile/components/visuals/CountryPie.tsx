import { useDatabase } from "@/hooks/useDatabase"
import { IGetBagCount, IGetCountryBag } from "@/services/db/types"
import { useEffect, useState } from "react"
import { BarGraph } from "../utils/BarChart"
import { PieChart } from "../utils/PieChart"

interface CountryBarChartProps {
  countryData: IGetCountryBag[] | null
  selectedIndex: number | null
  setSelectedIndex: React.Dispatch<React.SetStateAction<number | null>>
}

function CountryBarChart({
  countryData,
  selectedIndex,
  setSelectedIndex,
}: CountryBarChartProps) {
  return (
    <BarGraph
      data={
        countryData
          ?.map((data) => {
            return { label: data.country, count: data.count }
          })
          .sort((a, b) => b.count - a.count) || null
      }
      title={null}
      orientation='horizontal'
      yLabel={"count"}
      selectedIndex={selectedIndex}
      setSelectedIndex={setSelectedIndex}
      formatXLabel={(value, index) =>
        countryData
          ? `${countryData.sort((a, b) => b.count - a.count)[index].count} - ${value}`
          : value
      }
    />
  )
}

export function CountryPie() {
  const database = useDatabase()
  const [countryData, setCountryData] = useState<IGetCountryBag[] | null>(null)
  const [bagCount, setBagCount] = useState<IGetBagCount | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  useEffect(() => {
    if (!database) return

    database.getBagsByCountry().then((countryData) => {
      setCountryData(countryData)
    })
    database.getBagCount().then((bagCount) => {
      setBagCount(bagCount)
    })
  }, [database])

  return (
    <>
      <PieChart
        data={
          countryData
            ?.map((data) => {
              return { label: data.country, count: data.count }
            })
            .sort((a, b) => b.count - a.count) || null
        }
        title='Bags per country'
        centerLabel={`${bagCount?.count} bags`}
        centerLabelSub={`${bagCount?.distinctCount} different fells`}
        selectedIndex={selectedIndex}
        setSelectedIndex={setSelectedIndex}
        maxLegendItems={3}
        expandableContent={
          <CountryBarChart
            countryData={countryData}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
          />
        }
      />
    </>
  )
}
