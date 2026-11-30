import { getSetting, useAuth } from "alex-evo-sh-auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import i18n, { applyLanguage, DEFAULT_LANGUAGE } from "./index";

const SETTINGS_TIMEOUT_MS = 10000;

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number): Promise<T | undefined> =>
	Promise.race([
		promise,
		new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), timeoutMs)),
	]);

/**
 * Синхронизирует язык интерфейса с пользовательской настройкой AuthService.
 * SmartHome не хранит собственную настройку языка: значение всегда
 * запрашивается через alex-evo-sh-auth. Для неавторизованных пользователей
 * и при любых ошибках используется язык по умолчанию SmartHome.
 */
export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
	const { user, loading, authManager } = useAuth();
	const { ready } = useTranslation();
	const [initialized, setInitialized] = useState(false);
	const currentLangRef = useRef<string>(i18n.language);

	const syncLanguage = useCallback(async () => {
		let language: string | undefined = DEFAULT_LANGUAGE;
		if (user && authManager) {
			try {
				language = (await withTimeout(getSetting(authManager, "language"), SETTINGS_TIMEOUT_MS)) || DEFAULT_LANGUAGE;
			} catch {
				language = DEFAULT_LANGUAGE;
			}
		}
		if (language !== currentLangRef.current) {
			await applyLanguage(language);
			currentLangRef.current = i18n.language;
		}
	}, [user, authManager]);

	useEffect(() => {
		if (loading) return;
		let cancelled = false;
		void syncLanguage().finally(() => {
			if (!cancelled) setInitialized(true);
		});
		return () => {
			cancelled = true;
		};
	}, [loading, syncLanguage]);

	// Повторная синхронизация при возвращении на вкладку: если язык изменён
	// в настройках AuthService, интерфейс обновится без перезагрузки страницы.
	useEffect(() => {
		const onVisibility = () => {
			if (document.visibilityState === "visible") void syncLanguage();
		};
		document.addEventListener("visibilitychange", onVisibility);
		return () => document.removeEventListener("visibilitychange", onVisibility);
	}, [syncLanguage]);

	if (!initialized || !ready) return null;

	return <>{children}</>;
};
