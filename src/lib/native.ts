import { useHydrated } from "@tanstack/react-router";

export const isIosPlatform = (platform: string | null | undefined) => platform === "ios";

type NativeWindow = Window & { Capacitor?: { getPlatform?: () => string } };

/** Browser globals are read only after hydration, keeping SSR and the first client render identical. */
export function useHidePaidSubscriptions() {
  const hydrated = useHydrated();
  return hydrated && isIosPlatform((window as NativeWindow).Capacitor?.getPlatform?.());
}
