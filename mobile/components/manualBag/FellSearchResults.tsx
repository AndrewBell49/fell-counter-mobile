import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { M_TO_FT } from "@/constants/constants"
import { FellFromSearch } from "@/services/strava/search"
import { Ionicons } from "@expo/vector-icons"
import React from "react"
import { FlatList, Pressable, StyleSheet, View } from "react-native"
import { Loading } from "../utils/Loading"

interface FellSearchResultsProps {
  results: FellFromSearch[]
  onSelect: (fell: FellFromSearch) => void
  loading: boolean
  emptyMessage?: string
  maxHeight?: number
}

export function FellSearchResults({
  results,
  onSelect,
  loading,
  emptyMessage = "No fells found",
  maxHeight = 275,
}: FellSearchResultsProps) {
  return (
    <View style={[styles.container, { maxHeight }]}>
      {loading ? (
        <View style={styles.stateContainer}>
          <Loading
            size={20}
            message={"Searching fells..."}
            horizontalMessage={true}
          />
          {/* <Text style={styles.stateText}>Searching fells...</Text> */}
        </View>
      ) : results.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{emptyMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id.toString()}
          keyboardShouldPersistTaps='handled'
          nestedScrollEnabled
          renderItem={({ item, index }) => {
            const elevationFeet = Math.round(item.elevation * M_TO_FT)
            const isLast = index === results.length - 1

            return (
              <Pressable
                style={({ pressed }) => [
                  styles.row,
                  !isLast && styles.rowBorder,
                  pressed && styles.rowPressed,
                ]}
                onPress={() => onSelect(item)}>
                <View style={styles.textCol}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>{item.country}</Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.metaText}>
                      {item.elevation}m ({elevationFeet}ft)
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name='chevron-forward'
                  size={16}
                  color={COLOURS.textLight}
                />
              </Pressable>
            )
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLOURS.card,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLOURS.border,
  },
  rowPressed: {
    backgroundColor: COLOURS.cardSecondary,
  },
  textCol: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: COLOURS.text,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: COLOURS.textLight,
  },
  dot: {
    fontSize: 12,
    color: COLOURS.textLight,
  },
  emptyContainer: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: COLOURS.textLight,
  },
  stateContainer: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stateText: {
    fontSize: 14,
    color: COLOURS.textLight,
  },
})
