import React from "react";

import "./CurtainsVisual.scss";

interface CurtainsVisualProps {
    position?: number | null;
}

export const CurtainsVisual: React.FC<CurtainsVisualProps> = ({
    position = 0
}) => {
    const progress = Math.max(0, Math.min(100, position ?? 0)) / 100;

    // Ширина каждой шторы: от 64px до 12px
    const curtainWidth = 64 - progress * 52;

    // Положение внешних краёв штор
    const leftEnd = 36 + curtainWidth;
    const rightStart = 164 - curtainWidth;

    return (
        <svg
            className="curtains-visual"
            viewBox="0 0 200 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Стена */}
            <rect
                x="8"
                y="8"
                width="184"
                height="164"
                rx="16"
                className="curtains-visual__wall"
            />

            {/* Карниз */}
            <path
                d="M28 25H172"
                className="curtains-visual__rail"
            />

            {/* Оконная рама */}
            <rect
                x="30"
                y="25"
                width="140"
                height="130"
                rx="4"
                className="curtains-visual__window"
            />

            {/* Стекло */}
            <rect
                x="36"
                y="31"
                width="128"
                height="118"
                className="curtains-visual__glass"
            />

            {/* Разделение окна */}
            <path
                d="M100 31V149 M36 90H164"
                className="curtains-visual__window-divider"
            />

            {/* Левая штора */}
            <path
                d={`
                    M36 31
                    H${leftEnd}
                    V149
                    H36
                    Z
                `}
                className="curtains-visual__fabric"
            />

            {/* Правая штора */}
            <path
                d={`
                    M${rightStart} 31
                    H164
                    V149
                    H${rightStart}
                    Z
                `}
                className="curtains-visual__fabric"
            />

            {/* Складки левой шторы */}
            <path
                d={`
                    M${36 + curtainWidth * 0.25} 31 V149
                    M${36 + curtainWidth * 0.5} 31 V149
                    M${36 + curtainWidth * 0.75} 31 V149
                `}
                className="curtains-visual__fold"
            />

            {/* Складки правой шторы */}
            <path
                d={`
                    M${164 - curtainWidth * 0.25} 31 V149
                    M${164 - curtainWidth * 0.5} 31 V149
                    M${164 - curtainWidth * 0.75} 31 V149
                `}
                className="curtains-visual__fold"
            />
        </svg>
    );
};