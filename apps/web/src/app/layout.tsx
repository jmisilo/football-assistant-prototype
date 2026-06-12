import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { FC, PropsWithChildren } from "react";
import { cn } from "@football-assistant/utilities/cn";
import QueryClientProvider from "./_components/query-client-provider";

const interDisplay = localFont({
  src: [
    {
      path: "./_utils/fonts/inter-display/InterDisplay-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./_utils/fonts/inter-display/InterDisplay-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./_utils/fonts/inter-display/InterDisplay-Italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-inter-display",
});

export const metadata: Metadata = {
  title: "Football Assistant",
  description: "AI-assisted football visualizations powered by StatsBomb data.",
};
// {process.env.NODE_ENV === "development" && (
//   <head>
//     {/* eslint-disable-next-line */}
//     <script crossOrigin="anonymous" src="//unpkg.com/react-scan/dist/auto.global.js" />
//   </head>
// )}

const RootLayout: FC<PropsWithChildren> = ({ children }) => {
  return (
    <html
      lang="en"
      className={cn(interDisplay.className, interDisplay.variable, "h-full antialiased")}
    >
      <body className="min-h-full flex flex-col bg-zinc-100 text-zinc-900">
        <QueryClientProvider>{children}</QueryClientProvider>
      </body>
    </html>
  );
};

export default RootLayout;
