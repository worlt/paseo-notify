# Paseo Notify

Paseo Notify sends alerts for Paseo Agent completion, failure, cancellation, and permission-waiting events, and keeps up to 100 compact notification records in Paseo. Its settings cover event types, reminder behavior, and notification detail. The interface follows Paseo's current locale and supports English and Simplified Chinese.

The plugin sends desktop and mobile alerts through Paseo's unified notification API. The default short summary may contain a redacted reply preview. Minimal detail includes only status and workspace. Settings and recent history stay in Paseo's local plugin storage. The plugin stores no push tokens or secrets and makes no direct requests to third-party push services.

If native Paseo Agent alerts are disabled on desktop and mobile notifications are off, also disable **Let Paseo notify when this Agent is not visible** in the plugin settings. Otherwise, events outside the visible session may only be recorded. Paseo Notify does not handle terminal events. Offline mobile delivery still depends on the Paseo Daemon, official push configuration, device pairing, and system state. Paseo Pulse does not currently register an Expo Push Token, so offline delivery to Pulse is not guaranteed. The plugin API provides no receipt for OS alert display and no guaranteed separate desktop/mobile routing.

Pair it with [Paseo Pulse](https://github.com/worlt/Paseo-Pulse). The projects are installed and maintained separately. See the [complete English README](README.en.md).
