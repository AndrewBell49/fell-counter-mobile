import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { Ionicons } from "@expo/vector-icons"
import React, { useEffect, useRef } from "react"
import { Pressable, StyleSheet, TextInput, View } from "react-native"

interface SearchBarInputProps {
  value: string
  onChangeText: (text: string) => void
  onClear?: () => void
  placeholder?: string
  makeLowerSharp?: boolean
  selected?: string | null
  isSearching?: boolean
  onSearchingChange?: (isSearching: boolean) => void
}

export function SearchBarInput({
  value,
  onChangeText,
  onClear,
  placeholder = "Search title or keywords...",
  makeLowerSharp = false,
  selected = null,
  isSearching = false,
  onSearchingChange,
}: SearchBarInputProps) {
  const inputRef = useRef<TextInput>(null)
  const showSelected = selected !== null && !isSearching

  useEffect(() => {
    if (!isSearching) return

    const timeout = setTimeout(() => {
      inputRef.current?.focus()
    }, 50)

    return () => clearTimeout(timeout)
  }, [isSearching])

  const handlePressSelected = () => {
    onSearchingChange?.(true)
  }

  const handleClear = () => {
    if (onClear) {
      onClear()
    } else {
      onChangeText("")
    }
  }

  return (
    <View
      style={[
        styles.container,
        makeLowerSharp
          ? { borderBottomRightRadius: 0, borderBottomLeftRadius: 0 }
          : {},
      ]}>
      <Ionicons
        name={showSelected ? "checkmark-circle" : "search-outline"}
        size={18}
        color={showSelected ? COLOURS.primary : COLOURS.textLight}
        style={styles.searchIcon}
      />

      {showSelected ? (
        <Pressable
          style={styles.selectedContainer}
          onPress={handlePressSelected}>
          <Text style={styles.selectedText} numberOfLines={1}>
            {selected}
          </Text>
        </Pressable>
      ) : (
        <TextInput
          ref={inputRef}
          autoFocus={isSearching}
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => onSearchingChange?.(true)}
          placeholder={placeholder}
          placeholderTextColor={COLOURS.textLight}
          returnKeyType='search'
          autoCapitalize='none'
          autoCorrect={false}
        />
      )}

      {(showSelected || value.length > 0) && (
        <Pressable onPress={handleClear} style={styles.clearBtn}>
          <Ionicons name='close-circle' size={18} color={COLOURS.textLight} />
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLOURS.card,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    color: COLOURS.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  selectedContainer: {
    flex: 1,
    justifyContent: "center",
    height: "100%",
  },
  selectedText: {
    color: COLOURS.text,
    fontSize: 15,
    fontWeight: "700",
  },
  clearBtn: {
    padding: 4,
    marginLeft: 4,
  },
})
