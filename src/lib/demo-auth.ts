// SMS demo sessions never establish a real identity or administrative authority.
export function demoRole(role: string | null): "client" | "office" {
  return role === "office" ? "office" : "client";
}