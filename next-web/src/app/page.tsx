import { Center } from "@mantine/core";
import { UpAndRunningButton } from "./UpAndRunningButton";

/** Server component: renders the page shell and drops in the interactive button. */
export default function Home() {
  return (
    <Center mih="100vh">
      <UpAndRunningButton />
    </Center>
  );
}
