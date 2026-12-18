import { type PluginSurfaceProps, useSettings } from "@getpaseo/plugin/client";
import {
  Loading,
  ScrollView,
  SettingsAction,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useCallback, useMemo } from "react";
import { notifyText, useNotifyLocale } from "./locale";
import { Text, View } from "react-native";
import {
  type NotifyDetailLevel,
  type NotifySettings,
  notifySettings,
} from "../shared/settings";

export function NotifySettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(notifySettings);
  const locale = useNotifyLocale();
  const detailLevelOptions: readonly {
    label: string;
    value: NotifyDetailLevel;
  }[] = [
    {
      label: notifyText(
        locale,
        "简短摘要（附脱敏回复预览、错误或权限类型，类似原版通知）",
        "Short summary (redacted reply preview, error, or permission type)"
      ),
      value: "summary",
    },
    {
      label: notifyText(
        locale,
        "最小信息（仅状态与工作区，不含回复预览）",
        "Minimal (status and workspace only, no reply preview)"
      ),
      value: "minimal",
    },
  ];

  const styles = useMemo(
    () => ({
      root: {
        flex: 1,
        backgroundColor: theme.colors.surface0,
      },
      content: {
        padding: layout.compact ? 16 : 24,
        gap: 20,
      },
      errorBanner: {
        padding: 12,
        borderRadius: 8,
        backgroundColor: theme.colors.surface1,
        borderWidth: 1,
        borderColor: theme.colors.statusDanger,
      },
      errorText: {
        color: theme.colors.statusDanger,
        fontSize: 13,
      },
      noteText: {
        color: theme.colors.foregroundMuted,
        fontSize: 12,
      },
    }),
    [theme, layout.compact]
  );

  const updateField = useCallback(
    <Key extends keyof NotifySettings>(
      key: Key,
      value: NotifySettings[Key]
    ) => {
      if (settings.status !== "ready") {
        return;
      }
      const next: NotifySettings = {
        ...settings.values,
        [key]: value,
      };
      void settings.save(next, settings.revision);
    },
    [settings]
  );

  if (settings.status === "loading") {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  if (settings.status === "error") {
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <SettingsSection
          title={notifyText(locale, "加载设置失败", "Could not load settings")}
        >
          <SettingsCard>
            <SettingsAction
              label={notifyText(
                locale,
                "无法读取通知设置",
                "Could not read notification settings"
              )}
              hint={notifyText(
                locale,
                "请重试。如果问题仍然存在，请查看 Paseo 插件日志。",
                "Try again. If the problem continues, check Paseo plugin logs."
              )}
              actionLabel={notifyText(locale, "重试", "Retry")}
              disabled={settings.saving}
              onPress={() => {
                void settings.reload();
              }}
            />
          </SettingsCard>
        </SettingsSection>
      </ScrollView>
    );
  }

  if (settings.status === "invalid") {
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <SettingsSection
          title={notifyText(locale, "设置数据异常", "Invalid settings data")}
        >
          <SettingsCard>
            <SettingsAction
              label={notifyText(
                locale,
                "已保存的通知设置格式无效",
                "Saved notification settings are invalid"
              )}
              hint={notifyText(
                locale,
                "恢复默认设置以继续。",
                "Restore the defaults to continue."
              )}
              actionLabel={notifyText(
                locale,
                "恢复默认设置",
                "Restore defaults"
              )}
              disabled={settings.saving}
              onPress={() => {
                void settings.reset();
              }}
            />
          </SettingsCard>
        </SettingsSection>
      </ScrollView>
    );
  }

  const { values, saving, saveError } = settings;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {saveError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>
            {notifyText(locale, "保存失败：", "Could not save settings: ")}
            {saveError}
          </Text>
        </View>
      ) : null}

      <SettingsSection
        title={notifyText(locale, "1. 通知通道", "1. Notification channels")}
      >
        <SettingsCard>
          <SettingsSwitch
            label={notifyText(locale, "桌面通知", "Desktop notifications")}
            hint={notifyText(
              locale,
              "通过 Paseo 官方统一通知接口向桌面/Web 端发送提醒；与手机通知同时关闭时，插件将完全停止发送通知。",
              "Uses Paseo’s unified notification API for desktop and web. Notifications stop when both channels are off."
            )}
            value={values.desktopEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("desktopEnabled", next)}
          />
          <SettingsSwitch
            label={notifyText(
              locale,
              "手机通知（Paseo 官方内置推送）",
              "Mobile notifications (Paseo built-in delivery)"
            )}
            hint={notifyText(
              locale,
              "复用 Paseo 官方移动推送与 Relay，无需第三方账号或令牌。注：Paseo 原生通知为统一通道，如需仅关闭手机推送并保留桌面提醒，请在手机/iPad 的 Paseo 设置 → Notifications 或系统通知设置中关闭。",
              "Uses Paseo mobile delivery and Relay without third-party accounts or tokens. Paseo uses a unified native notification channel. To disable only mobile alerts, turn them off in Paseo or system notification settings on the device."
            )}
            value={values.mobileEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("mobileEnabled", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title={notifyText(locale, "2. 事件类型", "2. Event types")}
      >
        <SettingsCard>
          <SettingsSwitch
            label={notifyText(locale, "任务完成通知", "Task completed")}
            hint={notifyText(
              locale,
              "Agent 正常完成当前回合时提醒。",
              "Notify when an Agent turn completes successfully."
            )}
            value={values.onCompleted}
            disabled={saving}
            onValueChange={(next) => updateField("onCompleted", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "任务失败通知", "Task failed")}
            hint={notifyText(
              locale,
              "Agent 执行报错或异常中断时提醒。",
              "Notify when an Agent turn fails or stops unexpectedly."
            )}
            value={values.onFailed}
            disabled={saving}
            onValueChange={(next) => updateField("onFailed", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "任务取消通知", "Task canceled")}
            hint={notifyText(
              locale,
              "Agent 回合被取消时提醒。",
              "Notify when an Agent turn is canceled."
            )}
            value={values.onCanceled}
            disabled={saving}
            onValueChange={(next) => updateField("onCanceled", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "等待权限通知", "Permission required")}
            hint={notifyText(
              locale,
              "Agent 等待权限确认或提问时提醒（注：Paseo 注册权限钩子后，子 Agent 上报父 Agent 约有 20 秒宽限延迟）。",
              "Notify when an Agent waits for permission or a response. Child-Agent events may be delayed by about 20 seconds."
            )}
            value={values.onPermissionWaiting}
            disabled={saving}
            onValueChange={(next) => updateField("onPermissionWaiting", next)}
          />
          <SettingsSwitch
            label={notifyText(
              locale,
              "后台辅助 Agent 通知",
              "Background Agent notifications"
            )}
            hint={notifyText(
              locale,
              "默认关闭。开启后也会为 background 后台辅助 Agent 发送提醒。",
              "Off by default. Also notify for background Agents when enabled."
            )}
            value={values.includeBackgroundAgents}
            disabled={saving}
            onValueChange={(next) =>
              updateField("includeBackgroundAgents", next)
            }
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title={notifyText(locale, "3. 提醒行为", "3. Reminder behavior")}
      >
        <SettingsCard>
          <SettingsSwitch
            label={notifyText(
              locale,
              "当前窗口正查看该 Agent 时仍提醒",
              "Notify while viewing this Agent"
            )}
            hint={notifyText(
              locale,
              "开启后，只要 Paseo 页面可见且仍选中该会话，即使正在操作其他小窗，插件也会提醒。关闭后遵循 Paseo 的提醒规则。",
              "When enabled, notify while this Agent remains visible in Paseo, even if another window has keyboard focus. When off, follow Paseo notification behavior."
            )}
            value={values.notifyWhenFocused}
            disabled={saving}
            onValueChange={(next) => updateField("notifyWhenFocused", next)}
          />
          <SettingsSwitch
            label={notifyText(
              locale,
              "切走后由 Paseo 提醒（避免重复弹窗）",
              "Let Paseo notify when this Agent is not visible"
            )}
            hint={notifyText(
              locale,
              "开启后，完成、失败和权限提醒交给 Paseo。仅在确认正查看该会话且开启上方开关时，插件才补发。无法确认时仅记录，可能漏提醒。取消任务仍按原设置提醒。",
              "When enabled, Paseo handles completion, failure, and permission alerts. The plugin sends only when this session is confirmed visible and the option above is on. If visibility is unknown, it records the event without sending. Canceled tasks follow their own setting."
            )}
            value={values.skipWhenNativeNotified}
            disabled={saving}
            onValueChange={(next) =>
              updateField("skipWhenNativeNotified", next)
            }
          />
          <SettingsSwitch
            label={notifyText(locale, "通知声音", "Notification sound")}
            hint={notifyText(
              locale,
              "受操作系统勿扰模式及 Paseo 客户端通知静音设置限制。",
              "Subject to system Do Not Disturb and Paseo notification settings."
            )}
            value={values.soundEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("soundEnabled", next)}
          />
          <SettingsSwitch
            label={notifyText(
              locale,
              "本地通知历史",
              "Local notification history"
            )}
            hint={notifyText(
              locale,
              "在本地通知记录页面保留最近的精简提醒记录。",
              "Keep recent compact alerts in the local notification history."
            )}
            value={values.historyEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("historyEnabled", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title={notifyText(locale, "4. 隐私与日志", "4. Privacy and logs")}
      >
        <SettingsCard>
          <SettingsSelect
            label={notifyText(
              locale,
              "通知正文详细程度",
              "Notification detail"
            )}
            hint={notifyText(
              locale,
              "默认发送简短摘要，可能包含脱敏回复预览；最小信息模式仅含状态与工作区，不发送完整提示词、对话、代码、终端输出或凭据。",
              "Defaults to a short summary with a redacted reply preview. Minimal mode includes only status and workspace. Full prompts, conversations, code, terminal output, and credentials are not included."
            )}
            value={values.detailLevel}
            options={detailLevelOptions}
            disabled={saving}
            onValueChange={(next) => updateField("detailLevel", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "调试日志", "Debug logging")}
            hint={notifyText(
              locale,
              "默认关闭。仅记录事件类型、投递状态与脱敏错误，不记录正文和密钥。",
              "Off by default. Records event type, delivery status, and redacted errors, never message content or secrets."
            )}
            value={values.debugLogs}
            disabled={saving}
            onValueChange={(next) => updateField("debugLogs", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        title={notifyText(locale, "恢复默认", "Restore defaults")}
      >
        <SettingsCard>
          <SettingsAction
            label={notifyText(
              locale,
              "恢复所有通知开关为默认值",
              "Restore all notification settings"
            )}
            hint={notifyText(
              locale,
              "不会保存任何推送密钥或凭据；卸载插件时 Paseo 会自动清理本插件设置。",
              "No push keys or credentials are stored. Paseo removes plugin settings when the plugin is uninstalled."
            )}
            actionLabel={notifyText(locale, "恢复默认", "Restore defaults")}
            disabled={saving}
            onPress={() => {
              void settings.reset();
            }}
          />
          <SettingsRow
            label={notifyText(locale, "当前手机通道", "Current mobile channel")}
          >
            <Text style={styles.noteText}>
              {notifyText(
                locale,
                "Paseo 官方内置推送（零外部网络请求，零插件侧凭据）",
                "Paseo built-in delivery (no plugin credentials or direct external requests)."
              )}
            </Text>
          </SettingsRow>
          <SettingsRow
            label={notifyText(locale, "关闭与撤销方式", "Disable or revoke")}
          >
            <Text style={styles.noteText}>
              {notifyText(
                locale,
                "在手机 Paseo 设置或系统设置关闭通知、移除设备配对，或卸载本插件",
                "Disable notifications in Paseo or system settings, remove device pairing, or uninstall this plugin."
              )}
            </Text>
          </SettingsRow>
          <SettingsRow
            label={notifyText(locale, "当前版本状态", "Current status")}
          >
            <Text style={styles.noteText}>
              {notifyText(
                locale,
                "通知记录中的「由 Paseo 处理」表示插件未补发，系统是否弹窗取决于 Paseo 和系统设置。",
                "“Handled by Paseo” means the plugin did not send a duplicate. OS display depends on Paseo and system settings."
              )}
            </Text>
          </SettingsRow>
        </SettingsCard>
      </SettingsSection>
    </ScrollView>
  );
}
