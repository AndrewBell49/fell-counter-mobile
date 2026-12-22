import { COLOURS } from "@/constants/colours"
import DateTimePicker from "@react-native-community/datetimepicker"
import { useState } from "react"
import { Platform, Pressable, StyleSheet } from "react-native"
import { formatDate } from "../activityTab/utils"
import { Text } from "../utils/Text"

interface BagDatePickerProps {
  date: number
  setDate: React.Dispatch<React.SetStateAction<number>>
}

export function BagDatePicker({ date, setDate }: BagDatePickerProps) {
  const [show, setShow] = useState(false)

  if (Platform.OS === "ios") {
    return (
      <DateTimePicker
        value={new Date(date)}
        mode='date'
        maximumDate={new Date()}
        onChange={(_, selected) => {
          if (selected) setDate(selected.setHours(12, 0, 0, 0))
        }}
      />
    )
  }

  return (
    <>
      <Pressable style={styles.dateBtn} onPress={() => setShow(true)}>
        <Text style={styles.dateText}>{formatDate(date)}</Text>
      </Pressable>

      {show && (
        <DateTimePicker
          value={new Date(date)}
          mode='date'
          maximumDate={new Date()}
          onChange={(_, selected) => {
            setShow(false)
            if (selected) setDate(selected.setHours(12, 0, 0, 0))
          }}
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  dateBtn: {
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
})
