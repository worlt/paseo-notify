import { defineTranslations, useTranslation } from "@getpaseo/plugin/client";

const localeMessages = defineTranslations({
  resources: {
    en: { localeMarker: "English" },
    "zh-CN": { localeMarker: "简体中文" },
  },
});

export function useNotifyLocale() {
  const { locale } = useTranslation(localeMessages);
  return locale.toLowerCase() === "zh" || locale.toLowerCase().startsWith("zh-")
    ? "zh-CN"
    : "en";
}

export function notifyText(locale: string, chinese: string, english: string) {
  return locale === "zh-CN" ? chinese : english;
}
