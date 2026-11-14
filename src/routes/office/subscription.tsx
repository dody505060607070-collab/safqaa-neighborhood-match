import { createFileRoute, redirect } from "@tanstack/react-router";

// Offices have no subscription page: Safqa's team sets each office's period from the dashboard.
export const Route = createFileRoute("/office/subscription")({
  beforeLoad: () => { throw redirect({ to: "/office/home" }); },
});
