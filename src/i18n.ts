import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import zh_cn from "./locales/zh_cn.json"; // 1. Add import
import zh_tw from "./locales/zh_tw.json"; // 1. Add import

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    zh_cn: { translation: zh_cn },
    zh_tw: { translation: zh_tw }, // 2. Register resource
  },
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;