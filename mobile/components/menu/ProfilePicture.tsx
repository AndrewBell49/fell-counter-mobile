import { COLOURS } from "@/constants/colours"
import { useUser } from "@clerk/expo"
import { Ionicons } from "@expo/vector-icons"
import { useEffect, useState } from "react"
import { Image, StyleSheet, View } from "react-native"

export function ProfilePicture() {
  const { user } = useUser()
  const [hasError, setHasError] = useState(false)

  // Reset error state if the profile picture URL updates
  useEffect(() => {
    setHasError(false)
  }, [user?.imageUrl])

  const shouldShowFallback = !user?.imageUrl || hasError

  return (
    <View style={styles.container}>
      {!shouldShowFallback ? (
        <Image
          source={{ uri: user.imageUrl }}
          onError={() => setHasError(true)}
          style={styles.image}
        />
      ) : (
        <Ionicons
          name='person-circle-outline'
          size={100}
          color={COLOURS?.primary} // optional: use your COLOURS constant
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
})
