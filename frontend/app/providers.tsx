"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { useState } from "react";
import { setAuthTokenGetter } from "@/services/api";

function AuthTokenBridge() {
  const { getToken } = useAuth();
  // Set during render so child queries on first mount already have the getter.
  setAuthTokenGetter(() => getToken());
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 3_000,
            refetchOnWindowFocus: true,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={client}>
      <AuthTokenBridge />
      {children}
    </QueryClientProvider>
  );
}
