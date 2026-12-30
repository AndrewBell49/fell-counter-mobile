import { useUpdateActivities } from "@/hooks/useUpdateActivities"
import { useClerk } from "@clerk/expo"
import { Button } from "react-native"

export function LogoutButton() {
  const { signOut } = useClerk()
  const { deleteDatabase } = useUpdateActivities()

  async function handleSignOut() {
    await deleteDatabase()
    void signOut()
  }

  return (
    <Button
      title='Log Out'
      onPress={() => {
        handleSignOut()
      }}
    />
  )
}
