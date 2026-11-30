import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export const DEFAULT_LANGUAGE = "ru";
export const LOCALES_API_URL = "/api-devices/locales";

/**
 * Backend-загрузчик переводов: JSON-файлы хранятся на сервере SmartHome
 * и запрашиваются через его API. Локальных копий переводов во frontend нет.
 */
const apiBackend = {
	type: "backend" as const,
	read(
		language: string,
		_namespace: string,
		callback: (error: unknown, data?: Record<string, unknown>) => void
	) {
		fetch(`${LOCALES_API_URL}/${encodeURIComponent(language)}`)
			.then((response) => {
				if (!response.ok) {
					throw new Error(`Failed to load locale "${language}" (${response.status})`);
				}
				return response.json();
			})
			.then((data) => callback(null, data))
			.catch((error) => callback(error, undefined));
	},
};

i18n
	.use(apiBackend)
	.use(initReactI18next)
	.init({
		lng: DEFAULT_LANGUAGE,
		fallbackLng: DEFAULT_LANGUAGE,
		defaultNS: "translation",
		interpolation: { escapeValue: false },
		react: { useSuspense: false },
		returnEmptyString: false,
	});

export const applyLanguage = async (language?: string | null): Promise<void> => {
	const target = language && language.trim() ? language.trim() : DEFAULT_LANGUAGE;
	try {
		if (i18n.language !== target || !i18n.hasResourceBundle(target, "translation")) {
			await i18n.changeLanguage(target);
		}
	} catch {
		// Если выбранного файла перевода нет, используем язык по умолчанию.
		// Пользовательская настройка при этом не изменяется.
		if (i18n.language !== DEFAULT_LANGUAGE) {
			await i18n.changeLanguage(DEFAULT_LANGUAGE).catch(() => undefined);
		}
	}
};

export default i18n;
