import { createFileRoute, redirect } from "@tanstack/react-router";

// Removed from the dashboard at the owner's request; old links land on the overview.
export const Route = createFileRoute("/admin/tasks")({
  beforeLoad: () => { throw redirect({ to: "/admin" }); },
});
