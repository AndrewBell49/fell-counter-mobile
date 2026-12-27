import { useUpdateActivities } from "@/hooks/useUpdateActivities"
import { createContext, useContext } from "react"

type UpdateActivitiesContextValue = ReturnType<typeof useUpdateActivities>

export const UpdateActivitiesContext =
  createContext<UpdateActivitiesContextValue | null>(null)

export function UpdateActivitiesProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const value = useUpdateActivities()

  return (
    <UpdateActivitiesContext.Provider value={value}>
      {children}
    </UpdateActivitiesContext.Provider>
  )
}

export function useUpdateActivitiesContext() {
  const context = useContext(UpdateActivitiesContext)

  if (!context) {
    throw new Error(
      "useUpdateActivitiesContext must be used within an UpdateActivitiesProvider",
    )
  }

  return context
}
