# Paseo Notify

Paseo Notify 为 Paseo Agent 发送任务提醒，并在 Paseo 中保留精简通知记录。插件使用 Paseo 官方通知接口。手机离线投递取决于 Paseo Daemon 及其配置的 Expo Push Service、FCM/APNs、设备配对与系统设置。插件不提供独立推送服务。Pulse 当前不注册 Expo Push Token，因此不能保证 Pulse 离线收件。

使用说明和限制请参阅 [README.md](README.md)。
