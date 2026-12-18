<div align="center">
  <h1>Paseo Notify</h1>
  <p><strong>Agent task notifications for Paseo · Paseo Agent 任务提醒插件</strong></p>
  <p>
    <img alt="Paseo plugin" src="https://img.shields.io/badge/Paseo-plugin-6750A4" />
    <img alt="Bilingual" src="https://img.shields.io/badge/languages-English%20%7C%20简体中文-blue" />
  </p>
</div>

**中文** | [English](#english)

## 中文

Paseo Notify 是 Paseo 插件，为 Agent 任务完成、失败、取消或等待权限时发送提醒，并可在 Paseo 内查看精简通知记录。桌面与移动通知使用 Paseo 官方通知接口。手机离线推送仍取决于 Paseo Daemon、Expo Push Service、FCM/APNs、设备配对与系统通知设置。Pulse 当前不注册 Expo Push Token，因此不能保证 Pulse 离线收件。

建议与 [Paseo Pulse](https://github.com/worlt/Paseo-Pulse) 搭配使用。Pulse 增强 Android 端 Paseo，Notify 为 Paseo 会话提供任务提醒。Pulse 在线连接时可显示其收到的通知，离线推送能力受上述限制。两项目相互补充，分别安装和维护。

在 Paseo 插件设置中可配置通知通道、事件类型、提醒行为、记录和正文详细程度。默认正文尽量精简。插件不要求用户提供推送令牌，也不自行连接第三方推送服务。

### 安装与兼容性

需要 Paseo `0.20.3` 或更高版本。可以从本仓库获取插件源码并通过 Paseo 的插件管理功能安装。请参考 Paseo 官方插件安装说明。插件目录收录需经过 Paseo 插件注册表审核，仓库公开本身不代表已上架。

### 隐私与限制

通知摘要可能包含 Agent 回复的脱敏预览。选择最小信息可避免包含回复预览。插件设置和近期通知记录保存在 Paseo 插件本地存储中。启用移动通知时，通知内容会经 Paseo 官方通知链路处理，离线投递涉及 Paseo Daemon 和其配置的推送服务。系统是否显示通知取决于 Paseo 与操作系统设置。插件 API 不提供系统弹窗实际送达回执，也不支持独立的桌面/手机路由。

## English

Paseo Notify is a Paseo plugin that sends reminders when an Agent task completes, fails, is canceled, or waits for permission. It can also show a compact notification history in Paseo. Desktop and mobile notifications use Paseo's official notification API. Offline mobile delivery depends on the Paseo Daemon, Expo Push Service, FCM/APNs, device pairing, and system notification settings. Pulse currently does not register an Expo Push Token, so offline delivery to Pulse is not guaranteed.

Pair it with [Paseo Pulse](https://github.com/worlt/Paseo-Pulse) for a more complete Android setup. Pulse enhances Paseo on Android, while Notify provides task reminders for Paseo sessions. Pulse can show notifications it receives while connected. Offline delivery remains subject to the limitations above. The projects complement one another and are installed and maintained separately.

Configure notification channels, event types, reminder behavior, history, and message detail in Paseo's plugin settings. Notification text is kept concise by default. The plugin does not ask users for push tokens or connect to a third-party push service directly.

### Installation and compatibility

Requires Paseo `0.20.3` or later. Obtain the plugin source from this repository and install it through Paseo's plugin management. Follow Paseo's official plugin installation instructions. Registry inclusion requires review by the Paseo plugin registry. A public repository alone does not mean the plugin is listed.

### Privacy and limitations

Notification summaries may include a redacted preview of an Agent reply. Choose minimal detail to omit reply previews. Plugin settings and recent notification history are stored in Paseo's local plugin storage. When mobile notifications are enabled, notification content is handled through Paseo's official notification path. Offline delivery involves the Paseo Daemon and its configured push services. Whether the operating system displays a notification depends on Paseo and system settings. The plugin API provides no receipt for actual OS notification display and no separate desktop/mobile routing.
