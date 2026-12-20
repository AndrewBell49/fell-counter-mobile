import { ActivitySelect } from "@/components/manualBag/ActivitySelect"
import { FellSelect } from "@/components/manualBag/FellSelect"
import { SelectedFellInfo } from "@/components/manualBag/SelectedFellInfo"
import { Button } from "@/components/utils/Button"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { useApi } from "@/hooks/useApi"
import { useDatabase } from "@/hooks/useDatabase"
import { ActivityFromSearch, FellFromSearch } from "@/services/strava/search"
import { useState } from "react"
import { StyleSheet, View } from "react-native"

export default function ManualBagScreen() {
  const { request } = useApi()
  const database = useDatabase()

  const [selectedFell, setSelectedFell] = useState<FellFromSearch | null>(null)
  const [selectedActivity, setSelectedActivity] =
    useState<ActivityFromSearch | null>(null)
  const [selectedBagDate, setSelectedBagDate] = useState(new Date())
  const [fromActivity, setFromActivity] = useState(false)
  const canConfirm = Boolean(
    selectedFell && ((fromActivity && selectedActivity) || !fromActivity),
  )

  async function confirmBag() {
    if (canConfirm) {
      // const resp = await sendBagUpdates(
      //   [
      //     {
      //       fell_id: selectedFell.id,
      //       activity_id: fromActivity ? selectedActivity.id : null,
      //       bag_sequence: -1,
      //       bag_date: fromActivity
      //         ? selectedActivity.date
      //         : selectedBagDate.getTime(),
      //     },
      //   ],
      //   [],
      //   request,
      // )
      //   if (!database || !canConfirm) return
      // // Execute database deletion
      // await database.removeBag(bagId, request)
      // // Update state locally
      // setActivityInfo({
      //   ...activityInfo,
      //   baggedFells: activityInfo.baggedFells.filter(
      //     (bag) => bag.bagId !== bagId,
      //   ),
      // })
      // }
    }
  }

  return (
    <View style={styles.container}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.titleText}>
        Manually add a fell you have climbed
      </Text>
      <FellSelect
        selectedFell={selectedFell}
        setSelectedFell={setSelectedFell}
      />
      <SelectedFellInfo fell={selectedFell} />
      <ActivitySelect
        selectedActivity={selectedActivity}
        setSelectedActivity={setSelectedActivity}
        selectedBagDate={selectedBagDate}
        setSelectedBagDate={setSelectedBagDate}
        fromActivity={fromActivity}
        setFromActivity={setFromActivity}
      />
      <Button text='Confirm' onPress={confirmBag} disabled={!canConfirm} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 28,
    backgroundColor: COLOURS.background,
    padding: 6,
  },
  titleText: {
    fontSize: 22,
  },
})
