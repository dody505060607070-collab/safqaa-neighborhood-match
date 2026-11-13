import { Capacitor } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";

export type PushResult = "registered" | "web-unsupported" | "denied" | "signed-out" | "error";

/** Registers this phone for push notifications (native app only). Call from a button tap. */
export async function enablePush(): Promise<PushResult> {
  if (!Capacitor.isNativePlatform()) return "web-unsupported";
  const { data } = await supabase.auth.getUser();
  if (!data.user) return "signed-out";
  const { PushNotifications } = await import("@capacitor/push-notifications");
  let perm = await PushNotifications.checkPermissions();
  if (perm.receive !== "granted") perm = await PushNotifications.requestPermissions();
  if (perm.receive !== "granted") return "denied";
  return new Promise((resolve) => {
    PushNotifications.addListener("registration", async ({ value }) => {
      const { error } = await supabase.from("push_tokens").upsert({ token: value, user_id: data.user!.id, platform: Capacitor.getPlatform() as "android" | "ios", updated_at: new Date().toISOString() });
      resolve(error ? "error" : "registered");
    });
    PushNotifications.addListener("registrationError", () => resolve("error"));
    PushNotifications.addListener("pushNotificationActionPerformed", (a) => {
      const p = (a.notification.data as { path?: string })?.path;
      if (p && p.startsWith("/")) window.location.assign(p);
    });
    PushNotifications.register();
  });
}

/** Remove this device's tokens on sign-out so the next account doesn't receive them. */
export async function clearPushTokens(userId: string) {
  await supabase.from("push_tokens").delete().eq("user_id", userId);
}
