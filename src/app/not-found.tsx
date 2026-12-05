import type { Metadata } from "next";
import { StatusScreen } from "@/components/status-screen";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="That page is not on the list."
      body="The link may be old, or the product may have been removed. Head home or sign in and open the wish list."
    />
  );
}
