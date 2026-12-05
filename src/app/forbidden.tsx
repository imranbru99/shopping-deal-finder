import { StatusScreen } from "@/components/status-screen";

export default function Forbidden() {
  return (
    <StatusScreen
      code="403"
      title="You do not have access to that."
      body="Your role can use the wish list, but this action needs a different permission. Ask an admin if your household role should include it."
    />
  );
}
