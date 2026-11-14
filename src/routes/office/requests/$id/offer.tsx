import { createFileRoute, redirect } from "@tanstack/react-router";

// Offices no longer post offers or listings; they contact the requester directly.
export const Route = createFileRoute("/office/requests/$id/offer")({
  beforeLoad: ({ params }) => { throw redirect({ to: "/office/requests/$id", params: { id: params.id } }); },
});
