import {
    ObjectMap,
    ObjectNode
} from "./types"

/**
 * Получить узел по полному пути.
 *
 * Например:
 * device.lamp_1.state
 */
export const getObjectNode = (
    objectMap: ObjectMap,
    path: string
): ObjectNode | undefined => {

    const segments = path
        .split(".")
        .filter(Boolean)

    if (!segments.length) return undefined

    let current: ObjectNode | undefined = objectMap[segments[0]]

    if (!current) return undefined

    for (let i = 1; i < segments.length; i++) {
        current = current.children?.[segments[i]]

        if (!current) return undefined
    }

    return current
}

/**
 * Получить дочерние элементы узла.
 */
export const getObjectChildren = (
    objectMap: ObjectMap,
    path: string
): Record<string, ObjectNode> => {
    return getObjectNode(objectMap, path)?.children ?? {}
}

/**
 * Проверить существование пути.
 */
export const hasObjectPath = (
    objectMap: ObjectMap,
    path: string
): boolean => {
    return !!getObjectNode(objectMap, path)
}

/**
 * Отображаемое название узла.
 *
 * Если у узла задан label (например, name устройства),
 * используется он, иначе — системный ключ узла.
 */
export const getNodeLabel = (
    key: string,
    node?: ObjectNode
): string => node?.label || key

export interface ObjectNodeOption {
    value: string
    title: string
}

/**
 * Элементы выбора для дочерних узлов.
 *
 * value — системный ключ (system_name),
 * title — отображаемое название (name).
 */
export const getNodeOptions = (
    children: Record<string, ObjectNode> | undefined
): ObjectNodeOption[] =>
    Object.entries(children ?? {}).map(([key, node]) => ({
        value: key,
        title: getNodeLabel(key, node)
    }))

/**
 * Отображаемый вариант пути.
 *
 * Каждый сегмент заменяется на label узла,
 * если он задан:
 *
 * device.desk_lamp.state -> device → Настольная лампа → state
 *
 * Сегменты без label остаются без изменений.
 */
export const getPathDisplayLabel = (
    objectMap: ObjectMap,
    path: string,
    separator = " → "
): string => {
    const segments = path
        .split(".")
        .filter(Boolean)

    const labels: string[] = []

    let currentChildren: Record<string, ObjectNode> | undefined = objectMap

    for (const segment of segments) {
        const node: ObjectNode | undefined =
            currentChildren?.[segment]

        labels.push(getNodeLabel(segment, node))

        if (!node) {
            currentChildren = undefined
            continue
        }

        currentChildren = node.children
    }

    return labels.join(separator)
}

/**
 * Проверить, можно ли продолжить путь.
 */
export const hasObjectChildren = (
    objectMap: ObjectMap,
    path: string
): boolean => {
    return Object.keys(
        getObjectChildren(objectMap, path)
    ).length > 0
}