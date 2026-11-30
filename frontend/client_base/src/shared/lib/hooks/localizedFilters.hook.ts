import { FilterGroup, SelectedFilters } from "alex-evo-sh-ui-kit"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"

interface RawFilterGroup {
	name: string
	options: string[]
}

/**
 * Локализация фильтров устройств. Технические значения (type_mask, status)
 * остаются неизменными в логике фильтрации — переводится только отображение.
 */
export const useLocalizedDeviceFilters = (
	rawFilters: RawFilterGroup[],
	selectedFilters: SelectedFilters,
	setSelectedFilters: (filters: SelectedFilters) => void,
) => {
	const { t } = useTranslation()

	const localizeOption = useCallback((group: string, value: string): string => {
		if (group === "type_mask") return t(`deviceTypes.${value}`, value)
		if (group === "status") return t(`deviceStates.${value}`, value)
		return value
	}, [t])

	const localizeGroupName = useCallback(
		(group: string): string => t(`devices.filterGroups.${group}`, group),
		[t],
	)

	const filters = useMemo<FilterGroup[]>(
		() =>
			rawFilters.map(group => ({
				name: localizeGroupName(group.name),
				options: group.options.map(value => localizeOption(group.name, value)),
			})),
		[rawFilters, localizeGroupName, localizeOption],
	)

	const handleChangeFilter = useCallback(
		(changed: SelectedFilters) => {
			const raw: SelectedFilters = {}
			for (const key in changed) {
				const rawGroup = rawFilters.find(group => localizeGroupName(group.name) === key)?.name ?? key
				const rawOptions = rawFilters.find(group => group.name === rawGroup)?.options ?? []
				raw[rawGroup] = (changed[key] ?? []).map(
					value => rawOptions.find(option => localizeOption(rawGroup, option) === value) ?? value,
				)
			}
			setSelectedFilters(raw)
		},
		[rawFilters, localizeGroupName, localizeOption, setSelectedFilters],
	)

	const displayedSelectedFilters = useMemo<SelectedFilters>(() => {
		const result: SelectedFilters = {}
		for (const key in selectedFilters) {
			result[localizeGroupName(key)] = (selectedFilters[key] ?? []).map(value =>
				localizeOption(key, value),
			)
		}
		return result
	}, [selectedFilters, localizeGroupName, localizeOption])

	return { filters, displayedSelectedFilters, handleChangeFilter }
}
