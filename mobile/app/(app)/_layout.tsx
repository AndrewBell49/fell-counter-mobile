import { Loading } from "@/components/utils/Loading"
import { COLOURS } from "@/constants/colours"
import {
  DatabaseContext,
  ReadyDatabaseProvider,
} from "@/context/DatabaseContext"
import { useAuth } from "@clerk/expo"
import { useDrizzleStudio } from "expo-drizzle-studio-plugin"
import { Redirect, Stack } from "expo-router"
import React, { useContext } from "react"
import { Button, StyleSheet, Text, View } from "react-native"

export default function AppLayout() {
  const { isSignedIn } = useAuth()
  const { isReady, error, retryDatabase, database } =
    useContext(DatabaseContext)

  useDrizzleStudio(database?.database)

  if (!isSignedIn) {
    return <Redirect href='/sign-in' />
  }

  if (!isReady) {
    if (error) {
      console.error(error)
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>
            Your offline data is unavailable
          </Text>
          <Text style={styles.errorMessage}>
            We could not prepare the local database. Please try again.
          </Text>
          <Button title='Try again' onPress={() => void retryDatabase()} />
        </View>
      )
    }

    return (
      <View style={styles.loadingContainer}>
        <Loading message='Preparing your offline data...' />
      </View>
    )
  }

  return (
    <ReadyDatabaseProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name='(tabs)'
          options={{
            title: "Home",
          }}
        />
        <Stack.Screen
          name='fells/[id]'
          options={{
            headerShown: true,
            title: "Fell Details",
          }}
        />
        <Stack.Screen
          name='activities/[id]'
          options={{
            headerShown: true,
            title: "Activity Details",
          }}
        />
        <Stack.Screen
          name='manual-bag'
          options={{
            headerShown: true,
            title: "Manual Bag",
          }}
        />
      </Stack>
    </ReadyDatabaseProvider>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOURS.background,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: COLOURS.background,
  },
  errorTitle: {
    color: COLOURS.text,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  errorMessage: {
    color: COLOURS.textLight,
    fontSize: 15,
    textAlign: "center",
  },
})
