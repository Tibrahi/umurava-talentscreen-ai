import type { Metadata } from "next";
import "./globals.css";
import ReduxProvider from "@/components/providers/redux-provider";

export const metadata: Metadata = {
  title: "Umurava TalentScreen AI",
  description: "AI-powered talent screening dashboard for enterprise recruiters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}
