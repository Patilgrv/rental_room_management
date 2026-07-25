import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppFeedbackProvider } from "@/components/feedback/AppFeedbackProvider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Rental Room Manager",
  description: "Rental room billing and invoice management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppFeedbackProvider>{children}</AppFeedbackProvider>
      </body>
    </html>
  );
}
