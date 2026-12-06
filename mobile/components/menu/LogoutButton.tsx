import { useClerk } from "@clerk/expo"
import { Button } from "react-native"

export function LogoutButton() {
  const { signOut } = useClerk()
  return <Button title='Log Out' onPress={() => void signOut()} />
}
