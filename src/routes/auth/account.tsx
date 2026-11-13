import { createFileRoute, redirect } from "@tanstack/react-router";

// Email and Google sign-in were removed: phone (WhatsApp code) is the only sign-in method.
export const Route = createFileRoute("/auth/account")({ beforeLoad: () => { throw redirect({ to: "/auth/phone" }); } });
