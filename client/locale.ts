import { defineTranslations, useTranslation } from "@getpaseo/plugin/client";

const localeMessages = defineTranslations({
  resources: {
    en: { localeMarker: "English" },
    "zh-CN": { localeMarker: "简体中文" },
  },
});

export const pluginMessages = defineTranslations({
  resources: {
    en: {
      history: "Notification history",
      openHistory: "Open notification history",
    },
    "zh-CN": {
      history: "通知记录",
      openHistory: "打开通知记录",
    },
    zh: {
      history: "通知记录",
      openHistory: "打开通知记录",
    },
    "zh-Hans": {
      history: "通知记录",
      openHistory: "打开通知记录",
    },
    "zh-Hant": {
      history: "通知记录",
      openHistory: "打开通知记录",
    },
  },
});

export function useNotifyLocale() {
  const { locale } = useTranslation(localeMessages);
  return resolveNotifyLocale(locale);
}

export function resolveNotifyLocale(locale: string) {
  const normalized = locale.trim().toLowerCase();
  return normalized === "zh" || normalized.startsWith("zh-") ? "zh-CN" : "en";
}

export function notifyText(locale: string, chinese: string, english: string) {
  return locale === "zh-CN" ? chinese : english;
}
