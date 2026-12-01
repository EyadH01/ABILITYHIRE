import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser, logOut } from "./auth";
import { getUnreadCount } from "./notifications";

const NOTIFICATION_REFRESH_MILLISECONDS = 30_000;

export function useCurrentUser() {
  return useQuery({ queryKey: ["currentUser"], queryFn: getCurrentUser, staleTime: 60_000 });
}

export function useUnreadCount(isSignedIn: boolean) {
  return useQuery({
    queryKey: ["unreadCount"],
    queryFn: getUnreadCount,
    enabled: isSignedIn,
    refetchInterval: NOTIFICATION_REFRESH_MILLISECONDS,
  });
}

export function useLogOut() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: logOut, onSuccess: () => queryClient.clear() });
}
