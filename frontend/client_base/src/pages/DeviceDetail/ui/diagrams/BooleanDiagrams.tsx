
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
import { getBooleanFieldStatus } from "../../helpers/BooleanFieldStatus"
import { HISTORY_END, HISTORY_START } from "@src/entites/devices/consts"

export const BooleanTimelineChart: React.FC<DiagramProps> = ({
    data: fieldHistory,
    label
}) => {

    const { colors } = useContext<IColorContext>(ColorContext)
    const { t } = useTranslation()

    const chartRef = useRef<ChartJS<"line"> | null>(null)

    const now = HISTORY_END
    const historyStart = HISTORY_START

    const values = useMemo(() => {
        if (!fieldHistory?.data?.length) return []

        return fieldHistory.data
            .map(item => ({
                x: new Date(item.datatime).getTime(),
                y: getBooleanFieldStatus(
                    item.value,
                    fieldHistory.high,
                    fieldHistory.low
                ) ? 1 : 0
            }))
            .filter(item =>
                Number.isFinite(item.x)
            )
            .sort((a, b) => a.x - b.x)
    }, [fieldHistory])

    const chartData = useMemo<ChartData<"line">>(() => ({
        datasets: [{
            label: label ?? fieldHistory?.name ?? t("devices.state"),
            data: values,

            borderColor: colors.Tertiary_color,
            backgroundColor: colors.Tertiary_color,

            borderWidth: 2,

            stepped: "after",
            tension: 0,
            fill: false,

            pointRadius: 0,
            pointHoverRadius: 5,
            pointHitRadius: 8,

            parsing: false,
            normalized: true
        }]
    }), [values, colors, label, fieldHistory?.name, t])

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
                    color: "rgba(128, 128, 128, 0.15)"
                },

                ticks: {
                    maxTicksLimit: 8,
                    maxRotation: 0
                }
            },

            y: {
                min: 0,
                max: 1,

                ticks: {
                    stepSize: 1,

                    callback: (value) => {
                        return value === 1 ? "ON" : "OFF"
                    }
                },

                grid: {
                    color: "rgba(128, 128, 128, 0.15)"
                }
            }
        },

        plugins: {
            legend: {
                display: true,
                position: "top"
            },

            tooltip: {
                displayColors: false,

                callbacks: {
                    title: (items) => {
                        if (!items.length) return ""

                        const timestamp = items[0].parsed.x

                        if (timestamp === null) return ""

                        return new Date(timestamp).toLocaleString("ru-RU")
                    },

                    label: (ctx) => {
                        return `${ctx.dataset.label}: ${
                            ctx.parsed.y === 1 ? "ON" : "OFF"
                        }`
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

                    mode: "x"
                }
            }
        }
    }), [historyStart, now])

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
                    {t("devices.zoomHint")}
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
