import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { CurrentUser } from "../../api/auth";
import { destinationAfterSignIn } from "./accountRoutes";

export function useFinishSignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useCallback(
    async (user: CurrentUser, returnPath: string | null) => {
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "currentUser" });
      queryClient.setQueryData(["currentUser"], user);
      await navigate(destinationAfterSignIn(returnPath), { replace: true });
    },
    [navigate, queryClient],
  );
}
