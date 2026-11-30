
import { ColorContext, IColorContext } from "alex-evo-sh-ui-kit"
import type {
    Chart as ChartJS,
    ChartData,
    ChartOptions
} from "chart.js"
import { useContext, useMemo, useRef } from "react"
import { Line } from "react-chartjs-2"
import { useTranslation } from "react-i18next"

import "./chartSetup"
import { DiagramProps } from "./props"

import "./Diagramm.scss"
import { HISTORY_END, HISTORY_START } from "@src/entites/devices/consts"

export const NumberDiagram: React.FC<DiagramProps> = ({
    data: fieldHistory,
    label
}) => {

    const { colors } = useContext<IColorContext>(ColorContext)
    const { t, i18n } = useTranslation()

    const chartRef = useRef<ChartJS<"line"> | null>(null)

    const now = HISTORY_END
    const historyStart = HISTORY_START

    const values = useMemo(() => {
        if (!fieldHistory?.data?.length) return []

        return fieldHistory.data
            .map(item => ({
                x: new Date(item.datatime).getTime(),
                y: Number(item.value)
            }))
            .filter(item =>
                Number.isFinite(item.x) &&
                Number.isFinite(item.y)
            )
            .sort((a, b) => a.x - b.x)
    }, [fieldHistory])

    const chartData = useMemo<ChartData<"line">>(() => ({
        datasets: [{
            label: label ?? fieldHistory?.name ?? t("devices.value"),
            data: values,

            borderColor: colors.Tertiary_color,
            backgroundColor: colors.Tertiary_color,

            borderWidth: 2,
            fill: false,
            tension: 0,

            // Не рисуем тысячи точек одновременно
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHitRadius: 8,

            // Сохраняем резкие пики при прореживании
            parsing: false,
            normalized: true,

            // Важно: прореживание выполняется самим Chart.js
            // при большом количестве значений
        }]
    }), [values, colors, label, fieldHistory?.name])

    const options = useMemo<ChartOptions<"line">>(() => ({
        responsive: true,
        maintainAspectRatio: false,

        animation: false,

        parsing: false,
        normalized: true,

        interaction: {
            mode: "nearest",
            intersect: false,
            axis: "x"
        },

        scales: {
            x: {
                type: "time",

                time: {
                    unit: "hour",
                    displayFormats: {
                        hour: "HH:mm"
                    },
                    tooltipFormat: "dd.MM.yyyy HH:mm"
                },

                min: historyStart,
                max: now,

                grid: {
                    color: colors.Outline_variant_color
                },

                ticks: {
                    maxTicksLimit: 8,
                    maxRotation: 0
                },

                title: {
                    display: true,
                    text: t("devices.time")
                }
            },

            y: {
                type: "linear",

                grid: {
                    color: colors.Outline_variant_color
                },

                ticks: {
                    maxTicksLimit: 7
                },

                title: {
                    display: true,
                    text: t("devices.value")
                }
            }
        },

        plugins: {
            decimation: {
                enabled: true,
                algorithm: "min-max",
                samples: 600
            },

            legend: {
                display: true,
                position: "top"
            },

            tooltip: {
                enabled: true,
                displayColors: false,

                callbacks: {
                    title: (items) => {
                        if (!items.length) return ""

                        const timestamp = items[0].parsed.x

                        if (timestamp === null) return ""

                        return new Date(timestamp).toLocaleString(i18n.language)
                    },

                    label: (ctx) => {
                        return `${ctx.dataset.label}: ${ctx.parsed.y}`
                    }
                }
            },

            zoom: {
                limits: {
                    x: {
                        min: historyStart,
                        max: now,
                        minRange: 60 * 1000
                    }
                },

                pan: {
                    enabled: true,
                    mode: "x"
                },

                zoom: {
                    wheel: {
                        enabled: true,
                        speed: 0.1
                    },

                    pinch: {
                        enabled: true
                    },

                    drag: {
                        enabled: false
                    },

                    mode: "x"
                }
            }
        }
    }), [colors, historyStart, now, t, i18n.language])

    if (!fieldHistory || !values.length) {
        return (
            <div className="diagramm-min diagramm-empty">
                {t("devices.noData")}
            </div>
        )
    }

    return (
        <div className="diagramm-min diagramm-chart">
            <div className="diagramm-toolbar">
                <span className="diagramm-toolbar__hint">
                    {t("devices.zoomPanHint")}
                </span>

                <button
                    type="button"
                    className="diagramm-toolbar__reset"
                    onClick={() => chartRef.current?.resetZoom()}
                >
                    {t("devices.resetZoom")}
                </button>
            </div>

            <div className="diagramm-canvas">
                <Line
                    ref={chartRef}
                    data={chartData}
                    options={options}
                />
            </div>
        </div>
    )
}
