import { Text } from "@/components/utils/Text"
import { Condition } from "@/services/db/sqlite/schema"
import { ITrigInfo } from "@/services/db/types"
import { StyleSheet, View } from "react-native"

function buildTrigLengthStatement(length: number) {
  return `This fell has ${length > 1 ? length : "a"} trigpoint${length > 1 ? "s" : ""} at its summit`
}

function buildTrigTypeStatement(trigs: ITrigInfo[]) {
  const conditionCounts = new Map<Condition, number>()

  for (const trig of trigs) {
    conditionCounts.set(
      trig.condition,
      (conditionCounts.get(trig.condition) ?? 0) + 1,
    )
  }

  if (conditionCounts.size == 1) {
    if (trigs.length == 1) {
      return trigs[0].condition
    } else {
      return `all ${conditionCounts.keys().next().value}`
    }
  }

  const sortedConditions = Array.from(
    conditionCounts,
    ([condition, count]) => ({
      condition,
      count,
    }),
  ).sort((a, b) => b.count - a.count)

  let text = "("

  for (let i = 0; i < sortedConditions.length; i++) {
    text += `${sortedConditions[i].count} ${sortedConditions[i].condition}`
    if (i !== sortedConditions.length - 1) {
      text += ", "
    }
  }
  return `${text})`
}

export default function TrigpointInfo({ trigs }: { trigs: ITrigInfo[] }) {
  if (trigs.length == 0) return

  return (
    <View style={styles.container}>
      {
        <Text>
          {buildTrigLengthStatement(trigs.length)}{" "}
          {buildTrigTypeStatement(trigs)}
        </Text>
      }
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 20,
  },
})
