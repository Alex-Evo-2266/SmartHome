import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    TimeScale,
    Decimation
} from "chart.js"

import zoomPlugin from "chartjs-plugin-zoom"
import "chartjs-adapter-date-fns"

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    TimeScale,
    Decimation,
    zoomPlugin
)

export { ChartJS }