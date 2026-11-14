import { createFileRoute, redirect } from "@tanstack/react-router";

// Offices have no team page: Safqa's team sets each office's period from the dashboard.
export const Route = createFileRoute("/office/team")({
  beforeLoad: () => { throw redirect({ to: "/office/home" }); },
});
