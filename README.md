<div align="center">
  <img src="assets/paseo-notify-mark.svg" width="112" alt="Paseo Notify 图标" />
  <h1>Paseo Notify</h1>
  <p><strong>Paseo Agent 任务通知与通知记录插件</strong></p>
  <p>
    <img alt="Paseo 插件" src="https://img.shields.io/badge/Paseo-plugin-6750A4" />
    <img alt="支持简体中文和英文" src="https://img.shields.io/badge/languages-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-blue" />
    <img alt="Paseo 0.20.3 或更高版本" src="https://img.shields.io/badge/Paseo-0.20.3%2B-2E8B57" />
  </p>
  <p><a href="README.md">简体中文</a> · <a href="README.en.md">English</a></p>
  <p>
    <a href="#安装">安装指南</a> ·
    <a href="#开始使用">开始使用</a> ·
    <a href="#电脑端通知建议">电脑通知设置</a> ·
    <a href="#手机通知与-paseo-pulse">手机通知说明</a>
  </p>
</div>

---

Paseo Notify 会在 Agent 任务完成、失败、取消或等待权限时发送提醒，并在 Paseo 中保留精简通知记录。界面语言跟随 Paseo 设置，中文显示简体中文，其他语言显示英文。

建议与 [Paseo Pulse](https://github.com/worlt/Paseo-Pulse) 搭配使用。Notify 提供 Paseo 会话的任务提醒，Pulse 增强 Android 端的 Paseo 使用体验。两个项目独立安装和维护。

## 安装

需要 Paseo `0.20.3` 或更高版本。插件目录审核通过后，可在 Paseo 插件目录中搜索 `Paseo Notify` 安装。目前审核仍在进行，可以从 Git 仓库安装：

1. 在要运行插件的 Paseo 主机上打开“设置 → 插件”。
2. 确认主机的“启用插件”总开关已开启。插件是受信任代码，会在 Daemon 和 Paseo 客户端中运行，请先检查来源。
3. 在“插件来源”中输入 `git:worlt/paseo-notify`，选择“安装插件”。
4. 安装后启用 Paseo Notify，并确认状态为 `running`。从插件菜单打开设置。

也可以在 Daemon 主机上运行 `paseo plugin add git:worlt/paseo-notify`。具体步骤请参阅 [Paseo 插件指南](https://paseo.sh/docs/plugins.md)。

## 开始使用

在“设置 → 插件 → Paseo Notify”中选择要提醒的事件。桌面通知和任务完成提醒默认开启，手机通知默认关闭。可按需要启用失败、取消、等待权限提醒，以及本地通知记录。

点击侧栏铃铛图标可打开通知记录。默认最多在内存中保留最近 100 条精简记录。关闭通知历史后，插件不再保留新记录。

## 电脑端通知建议

如果希望由 Paseo Notify 统一发送电脑端 Agent 提醒，请在 Paseo 的“设置 → 通知”中关闭会与插件重复的原生 Agent 事件提醒，保留“插件通知”总开关，并在 Paseo Notify 中开启对应事件，例如“任务完成通知”。

如果插件的“手机通知”保持关闭，还要关闭插件内的“切走后由 Paseo 提醒（避免重复弹窗）”。否则，未显示在当前窗口的 Agent 事件会交给 Paseo 原生提醒处理，并可能只写入历史记录。关闭 Paseo 原生 Agent 提醒后，插件也需要负责这些事件。

若需要终端等待输入或终端命令完成提醒，请保留 Paseo 的终端通知开关，因为 Paseo Notify 不提供终端事件提醒。不要为了去重而关闭整个系统通知或“插件通知”总开关。

![Paseo 电脑端通知设置示例，中文界面](assets/paseo-notifications-settings-zh-CN.png)

插件无法读取操作系统是否实际显示了原生弹窗，也不能保证一条通知只送到桌面或手机。以上是减少 Agent 提醒重复的配置建议，不是对通知送达的保证。

## 手机通知与 Paseo Pulse

如需请求 Paseo 官方移动通知通道，在插件设置中开启“手机通知”，并在目标 Paseo 客户端和系统设置中允许通知。离线投递依赖 Paseo Daemon、已注册的 Expo Push Service、FCM/APNs 令牌、设备配对及系统状态。Pulse 当前不注册 Expo Push Token，因此不能保证 Pulse 离线时收到通知。在线连接和离线推送是不同情形。

桌面与移动通知共用 Paseo 的统一通知 API。插件开关可以控制是否请求通知以及是否携带移动目标提示，但 Paseo 插件 API 不提供操作系统显示回执，也无法保证严格的桌面／手机独立路由。

## 隐私与通知内容

- 默认使用简短摘要，可能包含经过脱敏的回复预览。
- 在“通知正文详细程度”中选择“最小信息”，通知仅包含状态与工作区，不带回复预览。
- 插件不会要求你填写推送令牌或密钥，也不会自行连接第三方推送服务。
- 设置与近期历史保存在 Paseo 的插件本地存储中。卸载插件可移除插件设置。
- 系统是否显示、播放声音或在锁屏展示内容，受 Paseo、操作系统和设备通知设置影响。

## 常见问题

**插件没有出现或未运行**

确认插件安装在当前连接的 Paseo 主机上，主机已开启“启用插件”总开关，Paseo Notify 自身也已启用。随后在“设置 → 插件”的插件菜单查看状态和日志。

**还是收到两条 Agent 完成提醒**

确认 Paseo 原生 Agent 提醒已关闭，“插件通知”总开关与 Paseo Notify 中对应的事件仍开启。若手机通知关闭，也要关闭插件的“切走后由 Paseo 提醒”选项。修改系统通知权限不能替代 Paseo 内的事件开关。

**手机离线时没有收到提醒**

检查 Daemon 与官方推送服务配置、设备配对、系统通知权限和省电限制。Pulse 当前未注册 Expo 推送令牌，不能依赖它离线接收官方移动推送。

## 相关项目

- [Paseo](https://github.com/getpaseo/paseo) — Agent 工作环境
- [Paseo Pulse](https://github.com/worlt/Paseo-Pulse) — Android 端 Paseo 增强项目
- [Paseo 插件目录](https://paseo.sh/plugins) — 审核通过后可在此查找

Paseo Notify 是非官方社区插件，与 Paseo 官方团队无隶属关系。
