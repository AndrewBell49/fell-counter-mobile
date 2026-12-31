import SafeScreen from "@/components/SafeScreen"
import { Button } from "@/components/utils/Button"
import { Loading } from "@/components/utils/Loading"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { OfflineModeContext } from "@/context/OfflineModeContext"
import { useUpdateActivitiesContext } from "@/context/UpdateActivitiesContext"
import { Ionicons } from "@expo/vector-icons"
import { Tabs } from "expo-router"
import React, { useEffect } from "react"
import { Image, StyleSheet, View } from "react-native"

export default function TabLayout() {
  const {
    trigger,
    updateDatabaseData,
    status,
    isReady,
    isOffline,
    offlineReason,
    isDormant,
    isFirstUpdate,
    error,
  } = useUpdateActivitiesContext()

  useEffect(() => {
    trigger()
  }, [])

  useEffect(() => {
    if (status === "completed" && isReady) {
      updateDatabaseData()
    }
  }, [status, isReady, updateDatabaseData])

  if (status === "failed") {
    return (
      <SafeScreen>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Could not sync your data</Text>
          <Text style={styles.errorMessage}>
            {error ?? "Something went wrong while updating your activities."}
          </Text>
          <Button text='Try again' onPress={trigger} />
        </View>
      </SafeScreen>
    )
  }

  if (status !== "ready") {
    let subMessage = undefined
    if (isFirstUpdate) {
      subMessage =
        "(This is your first time on the app, this may take several minutes. Feel free to leave and come back later while we process your activities)"
    } else if (isDormant) {
      subMessage =
        "(You have been inactive for a while, so loading may take longer than usual)"
    }
    return (
      <SafeScreen>
        <View style={styles.loadingContainer}>
          <Loading
            message='Syncing your activities...'
            subMessage={subMessage}
          />
        </View>
      </SafeScreen>
    )
  }

  return (
    <OfflineModeContext.Provider
      value={{ isOffline, reason: offlineReason, refresh: trigger }}>
      <SafeScreen>
        <View style={styles.tabsContainer}>
          <Tabs
            screenOptions={{
              headerShown: false,
              tabBarStyle: {
                backgroundColor: COLOURS.background,
                borderTopColor: COLOURS.border,
              },
              tabBarActiveTintColor: COLOURS.pop,
              tabBarInactiveTintColor: COLOURS.textLight,
            }}>
            <Tabs.Screen
              name='index'
              options={{
                title: "Bags",
                tabBarIcon: ({ color, size }) => (
                  <Image
                    source={require("@/assets/images/mountains.png")}
                    style={{ width: size, height: size, tintColor: color }}
                    resizeMode='contain'
                  />
                ),
              }}
            />
            <Tabs.Screen
              name='activities'
              options={{
                title: "Activities",
                tabBarIcon: ({ color, size }) => (
                  <Image
                    source={require("@/assets/images/compass.png")}
                    style={{ width: size, height: size, tintColor: color }}
                    resizeMode='contain'
                  />
                ),
              }}
            />
            <Tabs.Screen
              name='map'
              options={{
                title: "Map",
                tabBarIcon: ({ color }) => (
                  <Ionicons size={28} name='map' color={color} />
                ),
              }}
            />
            <Tabs.Screen
              name='extras'
              options={{
                title: "Extras",
                tabBarIcon: ({ color, size }) => (
                  <Image
                    source={require("@/assets/images/magnifying-glass.png")}
                    style={{ width: size, height: size, tintColor: color }}
                    resizeMode='contain'
                  />
                ),
              }}
            />
          </Tabs>
        </View>
      </SafeScreen>
    </OfflineModeContext.Provider>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOURS.background,
  },
  tabsContainer: {
    flex: 1,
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
