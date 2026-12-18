import type { NotifySettings } from "../shared/settings";

/**
 * Active mobile notification transport chosen in Stage 4:
 * - "paseo_native": reuses Paseo's built-in `server.notifications.send()` + Relay + official app.
 *   Requires zero external network calls and stores zero push credentials in the plugin.
 */
export type MobileChannelKind = "paseo_native";

export interface MobileChannelDescriptor {
  readonly kind: MobileChannelKind;
  readonly requiresExternalNetwork: false;
  readonly storesPluginCredentials: false;
}

export const ACTIVE_MOBILE_CHANNEL: Readonly<MobileChannelDescriptor> = {
  kind: "paseo_native",
  requiresExternalNetwork: false,
  storesPluginCredentials: false,
};

/**
 * Describes which channel switches requested delivery via Paseo's unified native notification API.
 */
export function resolveNativeChannelTargets(settings: NotifySettings): {
  shouldSend: boolean;
  desktopRequested: boolean;
  mobileRequested: boolean;
} {
  const desktopRequested = settings.desktopEnabled;
  const mobileRequested = settings.mobileEnabled;
  return {
    shouldSend: desktopRequested || mobileRequested,
    desktopRequested,
    mobileRequested,
  };
}
