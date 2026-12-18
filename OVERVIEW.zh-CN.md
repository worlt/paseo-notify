# Paseo Notify

Paseo Notify 为 Paseo Agent 的任务完成、失败、取消和等待权限事件提供提醒，并在 Paseo 中保留最多 100 条精简通知记录。设置页可以分别配置事件、提醒行为和通知正文详细程度；界面根据 Paseo 当前语言显示简体中文或英文。

插件通过 Paseo 官方统一通知 API 发送桌面和移动提醒。默认正文为简短摘要，可能包含经过脱敏的回复预览；选择“最小信息”后只包含状态与工作区。设置与近期记录保存在 Paseo 插件本地存储中。插件不保存推送令牌或密钥，也不直接连接第三方推送服务。

电脑端若关闭 Paseo 原生 Agent 提醒并改由插件负责，且手机通知处于关闭状态，还应关闭插件的“切走后由 Paseo 提醒”选项，否则未聚焦事件可能仅记入历史。Paseo Notify 不处理终端事件。手机通知离线投递仍依赖 Paseo Daemon、官方推送配置、设备配对和系统状态；Paseo Pulse 当前不注册 Expo Push Token，因此不能保证 Pulse 离线收件。插件 API 不提供系统弹窗送达回执或严格的桌面／手机独立路由。

建议与 [Paseo Pulse](https://github.com/worlt/Paseo-Pulse) 搭配使用。两个项目分别安装和维护。完整使用说明见[中文版 README](README.md)。
