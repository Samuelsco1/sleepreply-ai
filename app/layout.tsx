import type { Metadata } from "next";
import BrandingWrapper from "./branding-wrapper";
import "./globals.css";
import "./branding.css";

export const metadata: Metadata = {
  title: {
    default: "SleepReply AI | Smarter Customer Conversations",
    template: "%s | SleepReply AI",
  },

  description:
    "Turn every customer conversation into an opportunity. SleepReply AI helps businesses respond faster, understand customers better, and automate customer support.",

  keywords: [
    "SleepReply AI",
    "AI customer support",
    "AI reply assistant",
    "customer service automation",
    "shared inbox",
    "business messaging",
    "AI sales assistant",
    "customer conversation management",
  ],

  applicationName: "SleepReply AI",

  openGraph: {
    title: "SleepReply AI | Smarter Customer Conversations",
    description:
      "Respond faster, convert more customers, and automate customer conversations with SleepReply AI.",
    siteName: "SleepReply AI",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "SleepReply AI | Smarter Customer Conversations",
    description:
      "Your AI-powered customer reply assistant. Turn conversations into conversions.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#7257f5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <BrandingWrapper>{children}</BrandingWrapper>
      </body>
    </html>
  );
}