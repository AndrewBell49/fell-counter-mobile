import { Button } from "@/components/utils/Button"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { router } from "expo-router"
import { StyleSheet, View } from "react-native"

interface ManualBagButtonProps {
  text: string
  buttonText?: string
  activityId?: number | string | null
  fellId?: number | string | null
}

export default function ManualBagButton({
  buttonText = "Bag fell",
  text,
  activityId = null,
  fellId = null,
}: ManualBagButtonProps) {
  return (
    <View style={styles.bagButton}>
      <Text style={styles.bagText}>{text}</Text>
      <Button
        text={buttonText}
        onPress={() =>
          router.push({
            pathname: "/manual-bag",
            params: { activityId: activityId, fellId: fellId },
          })
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLOURS.background,
  },
  content: {
    padding: 20,
  },
  bagText: {
    fontSize: 16,
    paddingBottom: 10,
  },
  bagButton: {
    padding: 10,
  },
})
