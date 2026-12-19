import { UserIcon } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"

import "./UserAvatar.scss"

interface UserAvatarProps {
    /** Имя или логин пользователя, по первой букве строится аватар */
    name?: string | null
    /** Диаметр круга в пикселях */
    size?: number
    onClick?: () => void
    /** Текст всплывающей подсказки */
    title?: string
}

/** Цвета из палитры темы SmartHome, текст на них — белый (On-primary). */
const AVATAR_COLORS = [
    "var(--Primary-color)",
    "var(--Tertiary-color)",
    "var(--Secondary-color)",
]

/** Детерминированный выбор цвета: хэш имени -> индекс палитры. */
const pickColor = (name: string): string => {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) >>> 0
    }
    return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

export const UserAvatar: React.FC<UserAvatarProps> = ({ name, size = 40, onClick, title }) => {

    const normalized = (name ?? "").trim()
    const letter = normalized ? normalized[0].toUpperCase() : ""
    const color = useMemo(() => pickColor(normalized), [normalized])

    const style: React.CSSProperties = {
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.round(size * 0.45)}px`,
        backgroundColor: letter ? color : "var(--Surface-container-highest-color)",
    }

    const content = letter
        ? letter
        : <UserIcon/>

    if (onClick)
        return (
            <button
                type="button"
                className="user-avatar user-avatar_clickable"
                style={style}
                title={title}
                aria-label={title}
                onClick={(e) => {
                    e.stopPropagation()
                    onClick()
                }}
            >
                {content}
            </button>
        )

    return (
        <div className="user-avatar" style={style} title={title}>
            {content}
        </div>
    )
}
