import type { Metadata } from "next";
import MyCredits from "./MyCredits";

export const metadata: Metadata = {
  title: "My credits | BC Course Finder",
  description: "Track your BC graduation credits and see what you still need",
};

export default function CreditsPage() {
  return <MyCredits />;
}
