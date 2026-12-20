import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { ActivityFromSearch } from "@/services/strava/search"
import { Ionicons } from "@expo/vector-icons"
import React from "react"
import { FlatList, Pressable, StyleSheet, View } from "react-native"
import { formatDate } from "../activityTab/utils"
import { Loading } from "../utils/Loading"

interface ActivitySearchResultsProps {
  results: ActivityFromSearch[]
  onSelect: (activity: ActivityFromSearch) => void
  loading: boolean
  emptyMessage?: string
  maxHeight?: number
}

export function ActivitySearchResults({
  results,
  onSelect,
  loading,
  emptyMessage = "No activities found",
  maxHeight = 275,
}: ActivitySearchResultsProps) {
  return (
    <View style={[styles.container, { maxHeight }]}>
      {loading ? (
        <View style={styles.stateContainer}>
          <Loading
            size={20}
            message={"Searching activities..."}
            horizontalMessage={true}
          />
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
                    {item.name} {formatDate(item.date)}
                  </Text>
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
