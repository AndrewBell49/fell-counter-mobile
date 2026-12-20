import { COLOURS } from "@/constants/colours"
import DateTimePicker from "@react-native-community/datetimepicker"
import { useState } from "react"
import { Platform, Pressable, StyleSheet } from "react-native"
import { Text } from "../utils/Text"

interface BagDatePickerProps {
  date: Date
  setDate: React.Dispatch<React.SetStateAction<Date>>
}

export function BagDatePicker({ date, setDate }: BagDatePickerProps) {
  const [show, setShow] = useState(false)

  if (Platform.OS === "ios") {
    return (
      <DateTimePicker
        value={date}
        mode='date'
        maximumDate={new Date()}
        onChange={(_, selected) => {
          if (selected) setDate(selected)
        }}
      />
    )
  }

  return (
    <>
      <Pressable style={styles.dateBtn} onPress={() => setShow(true)}>
        <Text style={styles.dateText}>{date.toLocaleDateString("en-GB")}</Text>
      </Pressable>

      {show && (
        <DateTimePicker
          value={date}
          mode='date'
          maximumDate={new Date()}
          onChange={(_, selected) => {
            setShow(false)
            if (selected) setDate(selected)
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
