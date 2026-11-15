import { createFileRoute, redirect } from "@tanstack/react-router";

// Documents are now uploaded in the single office application form.
export const Route = createFileRoute("/office/setup/documents")({
  beforeLoad: () => { throw redirect({ to: "/office/setup/profile" }); },
});
