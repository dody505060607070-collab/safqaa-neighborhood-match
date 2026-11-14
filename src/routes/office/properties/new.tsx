import { createFileRoute, redirect } from "@tanstack/react-router";

// Offices no longer post offers or listings; they contact the requester directly.
export const Route = createFileRoute("/office/properties/new")({
  beforeLoad: () => { throw redirect({ to: "/office/home" }); },
});
