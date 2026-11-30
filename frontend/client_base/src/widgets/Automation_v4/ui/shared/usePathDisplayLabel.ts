import { getPathDisplayLabel } from "@src/shared/lib/object-map/utils";
import { useCallback } from "react";

import { useObjectMap } from "../selectFields/useObjectMap";

/**
 * Возвращает функцию, переводящую внутренний путь
 * (device.desk_lamp.state) в отображаемый вид
 * с обычными названиями устройств
 * (device → Настольная лампа → state).
 *
 * Сам путь при этом не изменяется: для идентификации,
 * сохранения и вычислений по-прежнему используется system_name.
 */
export function usePathDisplayLabel() {
  const objectMap = useObjectMap();

  return useCallback(
    (path: string) => getPathDisplayLabel(objectMap, path),
    [objectMap],
  );
}
