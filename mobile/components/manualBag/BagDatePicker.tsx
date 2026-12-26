import { COLOURS } from "@/constants/colours"
import DateTimePicker from "@react-native-community/datetimepicker"
import { useState } from "react"
import { Platform, Pressable, StyleSheet, View } from "react-native"
import { formatDate } from "../activityTab/utils"
import { Text } from "../utils/Text"

interface BagDatePickerProps {
  date: number | null
  setDate: React.Dispatch<React.SetStateAction<number | null>>
}

export function BagDatePicker({ date, setDate }: BagDatePickerProps) {
  const [show, setShow] = useState(false)
  const pickerValue = date !== null ? new Date(date) : new Date()

  const clearButton = date !== null && (
    <Pressable
      style={styles.clearBtn}
      onPress={() => setDate(null)}
      hitSlop={8}
      accessibilityRole='button'
      accessibilityLabel='Clear date'>
      <Text style={styles.clearText}>×</Text>
    </Pressable>
  )

  if (Platform.OS === "ios" && date !== null) {
    return (
      <View style={styles.row}>
        <DateTimePicker
          value={pickerValue}
          mode='date'
          maximumDate={new Date()}
          onChange={(_, selected) => {
            if (selected) setDate(selected.setHours(12, 0, 0, 0))
          }}
        />
        {clearButton}
      </View>
    )
  }

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.dateBtn}
        onPress={() => {
          if (Platform.OS === "ios") {
            const today = new Date()
            today.setHours(12, 0, 0, 0)
            setDate(today.getTime())
          } else {
            setShow(true)
          }
        }}>
        <Text style={styles.dateText}>
          {date !== null ? formatDate(date) : "No Date Selected"}
        </Text>
      </Pressable>

      {clearButton}

      {Platform.OS !== "ios" && show && (
        <DateTimePicker
          value={pickerValue}
          mode='date'
          maximumDate={new Date()}
          onChange={(_, selected) => {
            setShow(false)
            if (selected) setDate(selected.setHours(12, 0, 0, 0))
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateBtn: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOURS.card,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 12,
  },
  dateText: {
    fontSize: 15,
    fontWeight: "500",
    color: COLOURS.text,
  },
  clearBtn: {
    height: 44,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOURS.card,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 12,
  },
  clearText: {
    fontSize: 20,
    fontWeight: "500",
    color: COLOURS.text,
    lineHeight: 22,
  },
})
