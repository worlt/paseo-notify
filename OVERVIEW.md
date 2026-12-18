# Paseo Notify

Paseo Notify sends task notifications for Paseo Agents and keeps a compact notification history in Paseo. It uses Paseo's official notification API. Mobile offline delivery depends on the Paseo Daemon and its configured Expo Push Service, FCM/APNs, device pairing, and system settings. The plugin does not provide an independent push service. Pulse currently does not register an Expo Push Token, so offline delivery to Pulse is not guaranteed.

For setup instructions and limitations, see [README.md](README.md).
