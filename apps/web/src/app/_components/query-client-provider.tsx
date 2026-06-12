"use client";

import { QueryClient, QueryClientProvider as QCProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { type FC, type PropsWithChildren, useState } from "react";

const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // The match is static vendored data — never goes stale during a session.
        staleTime: Infinity,
        gcTime: Infinity,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });

const QueryClientProvider: FC<PropsWithChildren> = ({ children }) => {
  const [queryClient] = useState(makeQueryClient);

  return (
    <QCProvider client={queryClient}>
      {children}
      {/*{process.env.NODE_ENV === "development" && <ReactQueryDevtools initialIsOpen={false} />}*/}
    </QCProvider>
  );
};

export default QueryClientProvider;
