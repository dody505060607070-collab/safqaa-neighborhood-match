import { createFileRoute, redirect } from "@tanstack/react-router";

// The extra-details step was removed; old links continue straight to the review.
export const Route = createFileRoute("/requests/new/details")({
  beforeLoad: () => { throw redirect({ to: "/requests/new/review" }); },
});
