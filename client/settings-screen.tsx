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

const DETAIL_LEVEL_OPTIONS: readonly { label: string; value: NotifyDetailLevel }[] = [
  { label: "简短摘要（附脱敏回复预览、错误或权限类型，类似原版通知）", value: "summary" },
  { label: "最小信息（仅状态与工作区，不含回复预览）", value: "minimal" },
];

export function NotifySettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(notifySettings);
  const locale = useNotifyLocale();
  const detailLevelOptions: readonly { label: string; value: NotifyDetailLevel }[] = [
    { label: notifyText(locale, "????????????????????????????", "Short summary (redacted reply preview, error, or permission type)") , value: "summary" },
    { label: notifyText(locale, "????????????????????", "Minimal (status and workspace only, no reply preview)"), value: "minimal" },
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
    [theme, layout.compact],
  );

  const updateField = useCallback(
    <Key extends keyof NotifySettings>(key: Key, value: NotifySettings[Key]) => {
      if (settings.status !== "ready") {
        return;
      }
      const next: NotifySettings = {
        ...settings.values,
        [key]: value,
      };
      void settings.save(next, settings.revision);
    },
    [settings],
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
        <SettingsSection title="加载设置失败">
          <SettingsCard>
            <SettingsAction
              label="无法读取通知设置"
              hint={settings.error}
              actionLabel="重试"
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
        <SettingsSection title="设置数据异常">
          <SettingsCard>
            <SettingsAction
              label="已保存的通知设置格式无效"
              hint={settings.error}
              actionLabel="恢复默认设置"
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
          <Text style={styles.errorText}>保存失败：{saveError}</Text>
        </View>
      ) : null}

      <SettingsSection title={notifyText(locale, "1. 通知通道", "1. Notification channels")}>
        <SettingsCard>
          <SettingsSwitch
            label={notifyText(locale, "桌面通知", "Desktop notifications")}
            hint="通过 Paseo 官方统一通知接口向桌面/Web 端发送提醒；与手机通知同时关闭时，插件将完全停止发送通知。"
            value={values.desktopEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("desktopEnabled", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "手机通知（Paseo 官方内置推送）", "Mobile notifications (Paseo built-in delivery)")}
            hint="复用 Paseo 官方移动推送与 Relay，无需第三方账号或令牌。注：Paseo 原生通知为统一通道，如需仅关闭手机推送并保留桌面提醒，请在手机/iPad 的 Paseo 设置 → Notifications 或系统通知设置中关闭。"
            value={values.mobileEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("mobileEnabled", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={notifyText(locale, "2. 事件类型", "2. Event types")}>
        <SettingsCard>
          <SettingsSwitch
            label={notifyText(locale, "任务完成通知", "Task completed")}
            hint="Agent 正常完成当前回合时提醒。"
            value={values.onCompleted}
            disabled={saving}
            onValueChange={(next) => updateField("onCompleted", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "任务失败通知", "Task failed")}
            hint="Agent 执行报错或异常中断时提醒。"
            value={values.onFailed}
            disabled={saving}
            onValueChange={(next) => updateField("onFailed", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "任务取消通知", "Task canceled")}
            hint="Agent 回合被取消时提醒。"
            value={values.onCanceled}
            disabled={saving}
            onValueChange={(next) => updateField("onCanceled", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "等待权限通知", "Permission required")}
            hint="Agent 等待权限确认或提问时提醒（注：Paseo 注册权限钩子后，子 Agent 上报父 Agent 约有 20 秒宽限延迟）。"
            value={values.onPermissionWaiting}
            disabled={saving}
            onValueChange={(next) => updateField("onPermissionWaiting", next)}
          />
          <SettingsSwitch
            label={notifyText(locale, "后台辅助 Agent 通知", "Background Agent notifications")}
            hint="默认关闭。开启后也会为 background 后台辅助 Agent 发送提醒。"
            value={values.includeBackgroundAgents}
            disabled={saving}
            onValueChange={(next) => updateField("includeBackgroundAgents", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={notifyText(locale, "3. 提醒行为", "3. Reminder behavior")}>
        <SettingsCard>
          <SettingsSwitch
            label="当前窗口正查看该 Agent 时仍提醒"
            hint="开启后，只要 Paseo 页面可见且仍选中该会话，即使正在操作其他小窗，插件也会提醒。关闭后遵循 Paseo 的提醒规则。"
            value={values.notifyWhenFocused}
            disabled={saving}
            onValueChange={(next) => updateField("notifyWhenFocused", next)}
          />
          <SettingsSwitch
            label="切走后由 Paseo 提醒（避免重复弹窗）"
            hint="开启后，完成、失败和权限提醒交给 Paseo。仅在确认正查看该会话且开启上方开关时，插件才补发。无法确认时仅记录，可能漏提醒。取消任务仍按原设置提醒。"
            value={values.skipWhenNativeNotified}
            disabled={saving}
            onValueChange={(next) => updateField("skipWhenNativeNotified", next)}
          />
          <SettingsSwitch
            label="通知声音"
            hint="受操作系统勿扰模式及 Paseo 客户端通知静音设置限制。"
            value={values.soundEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("soundEnabled", next)}
          />
          <SettingsSwitch
            label="本地通知历史"
            hint="在本地通知记录页面保留最近的精简提醒记录。"
            value={values.historyEnabled}
            disabled={saving}
            onValueChange={(next) => updateField("historyEnabled", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={notifyText(locale, "4. 隐私与日志", "4. Privacy and logs")}>
        <SettingsCard>
          <SettingsSelect
            label={notifyText(locale, "通知正文详细程度", "Notification detail") }
            hint="默认仅发送最小信息，不发送完整提示词、对话内容、代码、终端输出或凭据。"
            value={values.detailLevel}
            options={detailLevelOptions}
            disabled={saving}
            onValueChange={(next) => updateField("detailLevel", next)}
          />
          <SettingsSwitch
            label="调试日志"
            hint="默认关闭。仅记录事件类型、投递状态与脱敏错误，不记录正文和密钥。"
            value={values.debugLogs}
            disabled={saving}
            onValueChange={(next) => updateField("debugLogs", next)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={notifyText(locale, "恢复默认", "Restore defaults")}>
        <SettingsCard>
          <SettingsAction
            label="恢复所有通知开关为默认值"
            hint="不会保存任何推送密钥或凭据；卸载插件时 Paseo 会自动清理本插件设置。"
            actionLabel="恢复默认"
            disabled={saving}
            onPress={() => {
              void settings.reset();
            }}
          />
          <SettingsRow label="当前手机通道">
            <Text style={styles.noteText}>Paseo 官方内置推送（零外部网络请求，零插件侧凭据）</Text>
          </SettingsRow>
          <SettingsRow label="关闭与撤销方式">
            <Text style={styles.noteText}>在手机 Paseo 设置或系统设置关闭通知、移除设备配对，或卸载本插件</Text>
          </SettingsRow>
          <SettingsRow label="当前版本状态">
            <Text style={styles.noteText}>通知记录中的「由 Paseo 处理」表示插件未补发，系统是否弹窗取决于 Paseo 和系统设置。</Text>
          </SettingsRow>
        </SettingsCard>
      </SettingsSection>
    </ScrollView>
  );
}

