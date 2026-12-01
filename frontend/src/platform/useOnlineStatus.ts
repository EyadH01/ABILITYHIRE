import { useSyncExternalStore } from "react";
import { platform } from ".";

export function useOnlineStatus() {
  return useSyncExternalStore(platform.network.subscribe, platform.network.isOnline);
}
