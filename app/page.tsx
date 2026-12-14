import type { Metadata } from "next";

import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "BookLoop — School books deserve another chapter",
  description:
    "Find affordable second-hand school textbooks or pass your books on to another student. A better way to learn, for less.",
  openGraph: {
    title: "BookLoop — School books deserve another chapter",
    description:
      "A warm, student-first marketplace for affordable second-hand school textbooks.",
    type: "website",
  },
};

export default function Home() {
  return <LandingPage />;
}
