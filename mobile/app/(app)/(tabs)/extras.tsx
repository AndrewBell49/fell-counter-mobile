import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { StyleSheet, View } from "react-native"

export default function ExtrasScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Extras</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLOURS.background,
  },
  title: {
    paddingTop: 100,
    fontSize: 30,
    textDecorationLine: "underline",
    color: COLOURS.text,
  },
  text: {
    display: "flex",
    fontWeight: "bold",
    fontSize: 28,
  },
})
