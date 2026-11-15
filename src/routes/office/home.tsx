import { createFileRoute, redirect } from "@tanstack/react-router";

// The office portal has three pages only: requests, account and help center.
export const Route = createFileRoute("/office/home")({
  beforeLoad: () => { throw redirect({ to: "/office/requests" }); },
});
