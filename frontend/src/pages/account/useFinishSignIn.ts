import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { matchRoutes, useNavigate } from "react-router";
import type { CurrentUser } from "../../api/auth";
import { APP_PATHS } from "../../navigation";
import { destinationAfterSignIn } from "./accountRoutes";

export function useFinishSignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useCallback(
    async (user: CurrentUser, returnPath: string | null) => {
      queryClient.setQueryData(["currentUser"], user);
      const destination = destinationAfterSignIn(user.role, returnPath);
      if (
        matchRoutes(
          APP_PATHS.map((path) => ({ path })),
          destination,
        )
      )
        await navigate(destination, { replace: true });
      else window.location.assign(destination);
    },
    [navigate, queryClient],
  );
}
