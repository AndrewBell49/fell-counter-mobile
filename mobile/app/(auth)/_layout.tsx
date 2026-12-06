import React from "react"
import { Redirect, Stack } from "expo-router"
import { useAuth } from "@clerk/expo"

export default function TabLayout() {
  const { isSignedIn } = useAuth()

  if (isSignedIn) {
    return <Redirect href={"/"} />
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  )
}
