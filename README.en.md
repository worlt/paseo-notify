<div align="center">
  <img src="assets/paseo-notify-mark.svg" width="112" alt="Paseo Notify icon" />
  <h1>Paseo Notify</h1>
  <p><strong>Agent task notifications and history for Paseo</strong></p>
  <p>
    <img alt="Paseo plugin" src="https://img.shields.io/badge/Paseo-plugin-6750A4" />
    <img alt="English and Simplified Chinese" src="https://img.shields.io/badge/languages-English%20%7C%20Simplified%20Chinese-blue" />
    <img alt="Requires Paseo 0.20.3 or later" src="https://img.shields.io/badge/Paseo-0.20.3%2B-2E8B57" />
  </p>
  <p><a href="README.md">简体中文</a> · <a href="README.en.md">English</a></p>
  <p>
    <a href="#installation">Installation</a> ·
    <a href="#getting-started">Getting started</a> ·
    <a href="#recommended-desktop-notification-settings">Desktop settings</a> ·
    <a href="#mobile-notifications-and-paseo-pulse">Mobile notifications</a>
  </p>
</div>

---

Paseo Notify alerts you when an Agent task completes, fails, is canceled, or waits for permission. It also keeps a compact notification history in Paseo. The interface follows Paseo's language, showing Simplified Chinese for Chinese locales and English otherwise.

Pair it with [Paseo Pulse](https://github.com/worlt/Paseo-Pulse). Notify adds task reminders to Paseo sessions, while Pulse enhances the Paseo experience on Android. The projects are installed and maintained separately.

## Installation

Requires Paseo `0.20.3` or later. Paseo Notify is a plugin source project, not a standalone APK or an app you install from an archive. You can install it directly from its GitHub repository or download the source ZIP and install the extracted local folder. Neither method depends on a plugin-directory listing.

### Option 1: Install from GitHub

1. In Paseo, open **Settings → Plugins** on the host where the plugin should run.
2. Make sure that host's **Enable plugins** switch is on. Plugin code runs in the Daemon and Paseo clients, so review and trust the source first.
3. Enter `git:worlt/paseo-notify` in **Plugin source**, then select **Install plugin**.
4. Enable Paseo Notify, confirm its status is `running`, and open its settings from the plugin menu.

You can also run this on the machine running the Daemon:

```bash
paseo plugin install git:worlt/paseo-notify
```

### Option 2: Download the source ZIP and install the local folder

1. Open the [Paseo Notify GitHub repository](https://github.com/worlt/paseo-notify), choose **Code → Download ZIP**, and extract the source, or [download the ZIP directly](https://github.com/worlt/paseo-notify/archive/refs/heads/main.zip). You can also clone the repository with Git.
2. Keep the extracted `paseo-notify` project folder. Do not select only its `client` or `server` subfolder. The correct folder root contains `paseo-plugin.json`, `index.client.tsx`, and `index.server.ts`.
3. Place that folder on the machine running the Paseo Daemon. If Paseo is connected to another host, use a path accessible on that host.
4. In Paseo **Settings → Plugins**, enter the full folder path in **Plugin source** and select **Install plugin**. For example, `C:\Users\your-name\Downloads\paseo-notify-main` on Windows or `/home/your-name/paseo-notify-main` on macOS/Linux.
5. Enable Paseo Notify and confirm its status is `running`.

You can also install the local directory from a terminal on the Daemon host:

```bash
paseo plugin install "/path/to/paseo-notify-main"
```

Windows PowerShell example:

```powershell
paseo plugin install "C:\Users\your-name\Downloads\paseo-notify-main"
```

Install the project folder containing `paseo-plugin.json`. Regular users do not need to run `npm install` first. That command is for development dependencies and local checks. If the plugin is not listed in Paseo's directory, use either the GitHub or local-folder method above.

> **Security note:** Paseo plugins run as trusted code. Server code has the Daemon user's permissions, and client code runs inside the Paseo app. Review the source and install only a repository version you trust.

## Getting started

Open **Settings → Plugins → Paseo Notify** and choose which events should notify you. Desktop notifications and task-completion alerts are enabled by default. Mobile notifications are off by default. You can also enable failure, cancellation, permission-waiting alerts, and local notification history.

Select the bell in the sidebar to open notification history. By default, up to 100 compact events are kept in memory. When history is disabled, new events are not retained there.

## Recommended desktop notification settings

If Paseo Notify should handle desktop Agent alerts, open Paseo **Settings → Notifications**, turn off the native Agent event alerts that the plugin will handle, keep the **Plugin notifications** master switch on, and enable the matching events in Paseo Notify, such as **Task completed**.

If **Mobile notifications** is off in Paseo Notify, also turn off **Let Paseo notify when this Agent is not visible** in the plugin settings. Otherwise, events for Agents outside the visible window are delegated to Paseo's native alerts and may only be recorded. Once native Agent alerts are disabled, the plugin needs to handle those events.

Keep Paseo's terminal alerts enabled if you need terminal input or command-completion reminders, because Paseo Notify does not handle terminal events. Do not disable operating-system notifications or the **Plugin notifications** master switch to deduplicate alerts.

![Example Paseo desktop notification settings in Chinese](assets/paseo-notifications-settings-zh-CN.png)

The plugin cannot tell whether the operating system actually displayed a native alert, and Paseo's plugin API does not guarantee separate desktop and mobile routes. This setup reduces duplicate Agent alerts, but it does not guarantee delivery.

## Mobile notifications and Paseo Pulse

To request Paseo's built-in mobile notification channel, enable **Mobile notifications** in the plugin settings and allow notifications in the target Paseo client and operating system. Offline delivery depends on the Paseo Daemon, a registered Expo Push Service configuration, FCM/APNs tokens, device pairing, and system state. Pulse currently does not register an Expo Push Token, so delivery to Pulse while offline is not guaranteed. Online connectivity and offline push are different cases.

Desktop and mobile notifications use Paseo's unified notification API. The plugin switches control whether it requests notifications and includes the mobile-target hint. The API provides no receipt that the operating system displayed an alert and cannot guarantee strict desktop/mobile routing.

## Privacy and notification content

- The default short summary may include a redacted preview of an Agent reply.
- Choose **Minimal** under **Notification detail** to include only status and workspace, without a reply preview.
- The plugin does not ask you for push tokens or secrets and does not connect to a third-party push service directly.
- Settings and recent history are kept in Paseo's local plugin storage. Uninstalling the plugin removes its settings.
- Paseo, the operating system, and device notification settings control whether an alert appears, plays a sound, or shows content on the lock screen.

## Troubleshooting

**The plugin is missing or not running**

Check that it is installed on the Paseo host you are viewing, that the host-wide **Enable plugins** switch is on, and that Paseo Notify itself is enabled. Check its status and logs from the plugin menu under **Settings → Plugins**.

**I still get duplicate Agent completion alerts**

Check that Paseo's native Agent alerts are off, while **Plugin notifications** and the matching Paseo Notify events are on. If mobile notifications are off, also turn off **Let Paseo notify when this Agent is not visible**. Operating-system permissions do not replace Paseo's event settings.

**No alert arrives while the phone is offline**

Check the Daemon and official push-service configuration, device pairing, operating-system notification permission, and battery restrictions. Pulse does not currently register an Expo push token, so it cannot be relied on for offline official push delivery.

## Related projects

- [Paseo](https://github.com/getpaseo/paseo) — Agentic development environment
- [Paseo Pulse](https://github.com/worlt/Paseo-Pulse) — Android enhancements for Paseo
- [Paseo plugin directory](https://paseo.sh/plugins) — Find the plugin after registry review

Paseo Notify is an unofficial community plugin and is not affiliated with the Paseo team.

## License

This project is proprietary and all rights are reserved. Personal evaluation of the repository is permitted. Copying, modifying, distributing, selling, sublicensing, or creating derivative works requires prior written permission from the copyright holder. See [LICENSE](LICENSE).