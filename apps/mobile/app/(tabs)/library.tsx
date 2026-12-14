import { appName } from "@field/shared";
import { Screen, Heading, Notice } from "../../components/ui";
import { useServiceHealth } from "../../hooks/useServiceHealth";
export default function Library() {
  const health = useServiceHealth();
  return (
    <Screen>
      <Heading>Library</Heading>
      <Notice message="Saved videos and watch history will be available in the next phase." />
      <Notice
        message={
          health.isPending
            ? "Checking catalogue connection…"
            : health.isSuccess
              ? appName + " service connected"
              : "Service unreachable"
        }
        retry={health.isError ? () => void health.refetch() : undefined}
      />
    </Screen>
  );
}
