import { FellMap } from "@/components/maps/FellMap"
import { Loading } from "@/components/utils/Loading"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { useDatabase } from "@/hooks/useDatabase"
import { Classification } from "@/services/db/sqlite/schema"
import { IGetFellLocations } from "@/services/db/types"
import { useEffect, useMemo, useState } from "react"
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native"

interface ClassificationOption {
  id: number
  name: string
  description: string
}

export default function MapScreen() {
  const database = useDatabase()
  const [fellLocations, setFellLocations] = useState<
    IGetFellLocations[] | null
  >(null)
  const [classifications, setClassifications] = useState<
    Classification[] | null
  >(null)
  const [selectedClassification, setSelectedClassification] = useState(8)
  const [pickerVisible, setPickerVisible] = useState(false)

  // Fetch classifications on mount
  useEffect(() => {
    if (!database) return
    let isCancelled = false

    database.getAllClassifications().then((data) => {
      if (!isCancelled) {
        setClassifications(data)
      }
    })

    return () => {
      isCancelled = true
    }
  }, [database])

  // Fetch fells when classification changes (guarded against out-of-order resolves)
  useEffect(() => {
    if (!database) return
    let isCancelled = false

    database
      .getBagLocationsByClassification(selectedClassification)
      .then((data) => {
        if (!isCancelled) {
          setFellLocations(data)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [database, selectedClassification])

  const pickerOptions: ClassificationOption[] = useMemo(() => {
    if (!classifications) return []
    return [
      {
        id: -1,
        name: "All bagged fells",
        description: "All of the fells in the world that you have climbed",
      },
      ...classifications.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
      })),
    ]
  }, [classifications])

  const classificationText = useMemo(() => {
    if (!classifications) return { title: "", subtitle: "" }

    if (selectedClassification === -1) {
      return {
        title: "All bagged fells",
        subtitle: "All of the fells in the world that you have climbed",
      }
    }

    const classification = classifications.find(
      (c) => c.id === selectedClassification,
    )
    if (!classification || !fellLocations) {
      return {
        title: `Classification ID: ${selectedClassification}`,
        subtitle: "",
      }
    }

    let fellsBagged = 0
    for (const f of fellLocations) {
      if (f.bagDates && f.bagDates.length > 0) {
        fellsBagged++
      }
    }

    const percentBagged =
      fellLocations.length > 0
        ? Math.round((fellsBagged / fellLocations.length) * 100)
        : 0

    let percentBaggedText = `${percentBagged}%`
    if (percentBagged === 0 && fellsBagged > 0) {
      percentBaggedText = "<1%"
    } else if (percentBagged === 100 && fellsBagged < fellLocations.length) {
      percentBaggedText = ">99%"
    }

    return {
      title: `${classification.name} (${percentBaggedText})`,
      subtitle: classification.description,
    }
  }, [classifications, fellLocations, selectedClassification])

  if (!fellLocations || !classifications) {
    return (
      <View style={styles.container}>
        <Loading />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Keep MapView mounted across classification changes (no key prop) */}
      <FellMap data={fellLocations} />

      {/* Empty State Overlay (avoids unmounting the native map) */}
      {fellLocations.length === 0 && (
        <View style={styles.emptyOverlay} pointerEvents='none'>
          <View style={styles.emptyBadge}>
            <Text style={styles.emptyText}>
              No fells found for this classification
            </Text>
          </View>
        </View>
      )}

      {/* Floating Classification Selector Button */}
      <Pressable
        style={({ pressed }) => [
          styles.pickerContainer,
          pressed && styles.pickerPressed,
        ]}
        onPress={() => setPickerVisible(true)}
        accessibilityRole='button'
        accessibilityLabel={`Select classification, currently ${classificationText.title}`}>
        <View style={styles.pickerTextWrap}>
          <Text style={styles.pickerText}>{classificationText.title}</Text>
          {Boolean(classificationText.subtitle) && (
            <Text style={styles.pickerTextSub}>
              {classificationText.subtitle}
            </Text>
          )}
        </View>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>

      {/* Pure-JS Classification Modal */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType='fade'
        onRequestClose={() => setPickerVisible(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Select classification</Text>
            <FlatList
              data={pickerOptions}
              keyExtractor={(item) => String(item.id)}
              style={styles.modalList}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedClassification
                return (
                  <Pressable
                    style={({ pressed }) => [
                      styles.optionRow,
                      isSelected && styles.optionRowSelected,
                      pressed && styles.optionRowPressed,
                    ]}
                    onPress={() => {
                      setSelectedClassification(item.id)
                      setPickerVisible(false)
                    }}>
                    <View style={styles.optionTextWrap}>
                      <Text
                        style={[
                          styles.optionTitle,
                          isSelected && styles.optionTitleSelected,
                        ]}>
                        {item.name}
                      </Text>
                      {Boolean(item.description) && (
                        <Text style={styles.optionSubtitle} numberOfLines={2}>
                          {item.description}
                        </Text>
                      )}
                    </View>
                    {isSelected && <Text style={styles.checkmark}>✓</Text>}
                  </Pressable>
                )
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBadge: {
    backgroundColor: COLOURS.card,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  emptyText: {
    fontSize: 16,
    color: COLOURS.text,
  },
  pickerContainer: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: COLOURS.card,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  pickerPressed: {
    opacity: 0.85,
  },
  pickerTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  pickerText: {
    color: COLOURS.text,
    fontSize: 16,
    fontWeight: "600",
  },
  pickerTextSub: {
    color: COLOURS.text,
    fontSize: 11,
    marginTop: 2,
    opacity: 0.7,
  },
  chevron: {
    color: COLOURS.text,
    fontSize: 18,
    opacity: 0.7,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 48,
  },
  modalCard: {
    backgroundColor: COLOURS.card,
    borderRadius: 16,
    maxHeight: "80%",
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  modalTitle: {
    color: COLOURS.text,
    fontSize: 16,
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(128, 128, 128, 0.3)",
  },
  modalList: {
    flexGrow: 0,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(128, 128, 128, 0.15)",
  },
  optionRowSelected: {
    backgroundColor: "rgba(128, 128, 128, 0.12)",
  },
  optionRowPressed: {
    opacity: 0.7,
  },
  optionTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  optionTitle: {
    color: COLOURS.text,
    fontSize: 15,
    fontWeight: "500",
  },
  optionTitleSelected: {
    fontWeight: "700",
  },
  optionSubtitle: {
    color: COLOURS.text,
    fontSize: 12,
    opacity: 0.65,
    marginTop: 2,
  },
  checkmark: {
    color: COLOURS.text,
    fontSize: 16,
    fontWeight: "700",
  },
})
