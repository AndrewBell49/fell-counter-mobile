import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { UserContext } from "@/context/UserContext"
import { deleteItem } from "@/services/storage/storage"
import { useContext } from "react"
import { Button, StyleSheet, View } from "react-native"

export default function ExtrasScreen() {
  const { setUser } = useContext(UserContext)

  async function handleLogout() {
    await deleteItem("sessionId")
    await deleteItem("name")
    setUser(null)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Extras</Text>
      <Button title='Logout' onPress={handleLogout} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLOURS.background,
  },
  title: {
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
