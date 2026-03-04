import React, { useState, useMemo, useEffect } from "react"
import { Analytics } from "@vercel/analytics/react"
import {
    BarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    LabelList,
    ComposedChart,
} from "recharts"
import { Lock, Maximize2, Minimize2, ChevronDown, Database } from "lucide-react"
import LogoImage from "./assets/Logo.png"
import { defaultRawData, defaultTargetData, KELOMPOK_LIST } from "./data.js"
import DataManager from "./DataManager.jsx"

const AuthScreen = ({ onAuthenticate }) => {
    const [pin, setPin] = useState("")
    const [error, setError] = useState("")
    const correctPin = import.meta.env.VITE_CORRECT_PIN

    const handleSubmit = (e) => {
        e.preventDefault()
        if (pin === correctPin) {
            localStorage.setItem("authenticated", "true")
            onAuthenticate(true)
        } else {
            setError("PIN tidak valid. Silakan coba lagi.")
            setTimeout(() => setError(""), 3000)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center p-4">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-orange-200 p-8 w-full max-w-md hover:shadow-3xl transition-all duration-300">
                <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center h-24 w-48 mb-4">
                        <img src={LogoImage} alt="Logo" />
                    </div>
                    <h1 className="text-2xl font-bold text-orange-800 mb-2">
                        Autentikasi Diperlukan
                    </h1>
                    <p className="text-sm text-orange-700">
                        Masukkan PIN untuk mengakses dashboard
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <div className="flex items-center border-2 border-orange-200 rounded-xl p-3 focus-within:border-orange-500 transition-all duration-200">
                            <Lock className="h-5 w-5 text-orange-500 mr-3" />
                            <input
                                type="password"
                                value={pin}
                                onChange={(e) => setPin(e.target.value)}
                                placeholder="Masukkan PIN"
                                className="flex-1 outline-none bg-transparent text-orange-800 placeholder-orange-300"
                                maxLength={10}
                                required
                            />
                        </div>
                        {error && (
                            <p className="text-red-500 text-sm mt-2">{error}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold py-3 px-4 rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all duration-300 shadow-md hover:shadow-lg"
                    >
                        Masuk
                    </button>
                </form>
            </div>
        </div>
    )
}

const TaxRevenueDashboard = ({ onLogout }) => {
    const [rawData, setRawData] = useState(() => {
        try {
            const saved = localStorage.getItem("padRawData")
            return saved ? JSON.parse(saved) : defaultRawData
        } catch {
            return defaultRawData
        }
    })
    const [targetData, setTargetData] = useState(() => {
        try {
            const saved = localStorage.getItem("padTargetData")
            return saved ? JSON.parse(saved) : defaultTargetData
        } catch {
            return defaultTargetData
        }
    })
    const [currentPage, setCurrentPage] = useState("dashboard")
    const [selectedChart, setSelectedChart] = useState("line")
    const [selectedMetric, setSelectedMetric] = useState("PENDAPATAN PAD")
    const [filterKelompok, setFilterKelompok] = useState("Semua")
    const [filterOPD, setFilterOPD] = useState("Semua")
    const [showTargetChart, setShowTargetChart] = useState(true)
    const [isChartFullscreen, setIsChartFullscreen] = useState(false)
    const [yearFrom, setYearFrom] = useState(2020)
    const [yearTo, setYearTo] = useState(2026)
    const allYears = [2020, 2021, 2022, 2023, 2024, 2025, 2026]
    const TOTAL_PREFIX = "__TOTAL__:"

    const handleLogout = () => {
        localStorage.removeItem("authenticated")
        localStorage.removeItem("loginTime")
        if (onLogout) onLogout(false)
    }

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape" && isChartFullscreen) {
                setIsChartFullscreen(false)
            }
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [isChartFullscreen])

    // Auto-save data to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem("padRawData", JSON.stringify(rawData))
    }, [rawData])
    useEffect(() => {
        localStorage.setItem("padTargetData", JSON.stringify(targetData))
    }, [targetData])

    // Transform data for charts
    const chartData = useMemo(() => {
        const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026]
        return years.map((year) => {
            const yearData = {
                year: year.toString(),
            }
            rawData.forEach((item) => {
                yearData[item.category] = item[year] / 1000000000 // Convert to billions
            })
            // Add target data with a suffix to distinguish from actual data
            targetData.forEach((item) => {
                yearData[`${item.category} (Target)`] = item[year] / 1000000000 // Convert to billions
            })
            return yearData
        })
    }, [rawData, targetData])

    // Derive available OPDs and filtered metric list based on kelompok/OPD filters
    const allOPDs = useMemo(() => {
        const opds = [
            ...new Set(rawData.map((d) => d.opd).filter((o) => o && o !== "-")),
        ]
        return opds.sort()
    }, [rawData])

    const availableMetrics = useMemo(() => {
        const filtered = rawData
            .filter(
                (item) =>
                    filterKelompok === "Semua" ||
                    item.kelompok === filterKelompok,
            )
            .filter((item) => filterOPD === "Semua" || item.opd === filterOPD)
            .map((item) => item.category)
        if (filterKelompok !== "Semua") {
            filtered.unshift(`${TOTAL_PREFIX}${filterKelompok}`)
        }
        return filtered
    }, [rawData, filterKelompok, filterOPD, TOTAL_PREFIX])

    // Get filtered data based on selected metric and year range
    const getFilteredData = () => {
        const isTotal = selectedMetric.startsWith(TOTAL_PREFIX)
        const kelompokName = isTotal
            ? selectedMetric.slice(TOTAL_PREFIX.length)
            : null

        if (isTotal) {
            // "PENDAPATAN PAD" = grand total of ALL items
            const matchKelompok =
                kelompokName === "PENDAPATAN PAD"
                    ? () => true
                    : (d) => d.kelompok === kelompokName
            return allYears
                .filter((y) => y >= yearFrom && y <= yearTo)
                .map((year) => {
                    const total =
                        rawData
                            .filter(matchKelompok)
                            .reduce((sum, d) => sum + (d[year] || 0), 0) /
                        1000000000
                    const totalTarget =
                        targetData
                            .filter(matchKelompok)
                            .reduce((sum, d) => sum + (d[year] || 0), 0) /
                        1000000000
                    return {
                        year: year.toString(),
                        [selectedMetric]: total,
                        [`${selectedMetric}_bar`]: total,
                        [`${selectedMetric} (Target)`]: totalTarget,
                        [`${selectedMetric} (Target)_bar`]: totalTarget,
                    }
                })
        }

        return chartData
            .filter((item) => {
                const y = parseInt(item.year)
                return y >= yearFrom && y <= yearTo
            })
            .map((item) => ({
                year: item.year,
                [selectedMetric]: item[selectedMetric],
                [`${selectedMetric}_bar`]: item[selectedMetric],
                [`${selectedMetric} (Target)`]:
                    item[`${selectedMetric} (Target)`],
                [`${selectedMetric} (Target)_bar`]:
                    item[`${selectedMetric} (Target)`],
            }))
    }

    const filteredData = getFilteredData()
    const displayMetric = selectedMetric.startsWith(TOTAL_PREFIX)
        ? `Total ${selectedMetric.slice(TOTAL_PREFIX.length)}`
        : selectedMetric

    const formatCurrency = (value) => {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value * 1000000000)
    }

    const formatCurrencyForLabel = (value) => {
        if (!value) return ""
        if (Math.abs(value) < 1) {
            // Convert to Juta (value is in Miliar, so × 1000 = Juta)
            return (
                new Intl.NumberFormat("id-ID", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                }).format(value * 1000) + " Jt"
            )
        }
        return (
            new Intl.NumberFormat("id-ID", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(value) + " M"
        )
    }

    // Calculate percentage change from previous year
    const calculatePercentageChange = (currentValue, previousValue) => {
        if (!previousValue || previousValue === 0) return null
        const change = ((currentValue - previousValue) / previousValue) * 100
        return change
    }

    // Custom Label Component for Bar Chart
    const CustomBarLabel = (props) => {
        const { x, y, width, height, value, index, dataKey } = props
        if (!value) return null

        const radius = 8
        // Determine if this is a target data point
        const isTarget = dataKey && dataKey.includes("Target")

        // Adjust position based on whether it's target or actual data
        // Target labels will be positioned higher than actual labels
        // Reduced offset values to prevent labels from being cut off
        const labelYOffset = isTarget ? 65 : 35 // Reduced from 90/50
        const labelY = y - labelYOffset
        const labelX = x + width / 2
        const formattedValue = formatCurrencyForLabel(value)
        const textWidth = formattedValue.length * 7
        const rectWidth = Math.max(80, textWidth + 16)

        // Get percentage change for bar chart
        let percentageChange = null
        if (index > 0 && filteredData[index - 1]) {
            // Find the current data key being displayed
            const currentData = filteredData[index]
            const previousData = filteredData[index - 1]

            // For single metric display, use the selected metric
            if (dataKey) {
                percentageChange = calculatePercentageChange(
                    currentData[dataKey],
                    previousData[dataKey],
                )
            }
        }

        // Adjust colors based on data type
        const fillColor = isTarget ? "#eff6ff" : "#fff7ed"
        const strokeColor = isTarget ? "#2563eb" : "#f97316"
        const textColor = isTarget ? "#1e40af" : "#9a3412"

        return (
            <g>
                <rect
                    x={labelX - rectWidth / 2}
                    y={labelY}
                    width={rectWidth}
                    height={percentageChange !== null ? 35 : 22}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={1}
                    rx={radius}
                    ry={radius}
                    opacity={0.95}
                />
                <text
                    x={labelX}
                    y={labelY + (percentageChange !== null ? 11 : 14)}
                    fill={textColor}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="12"
                    fontWeight="bold"
                >
                    {formattedValue}
                </text>
                {percentageChange !== null && (
                    <text
                        x={labelX}
                        y={labelY + 26}
                        fill={percentageChange >= 0 ? "#16a34a" : "#dc2626"}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="11"
                        fontWeight="bold"
                    >
                        {percentageChange >= 0 ? "↗" : "↘"}{" "}
                        {Math.abs(percentageChange).toFixed(1)}%
                    </text>
                )}
            </g>
        )
    }

    // Custom Label Component for data points (Line Chart)
    const CustomDataLabel = ({
        x,
        y,
        width,
        height,
        value,
        index,
        payload,
        dataKey,
    }) => {
        const radius = 8

        // Determine if this is a target data point
        const isTarget = dataKey && dataKey.includes("Target")

        // Adjust position based on whether it's target or actual data
        // Target labels will be positioned higher than actual labels
        // Reduced offset values to prevent labels from being cut off
        const labelYOffset = isTarget ? 60 : 30 // Reduced from 80/40
        const labelY = y - labelYOffset
        const labelX = x
        const formattedValue = formatCurrencyForLabel(value)
        const textWidth = formattedValue.length * 7
        const rectWidth = Math.max(80, textWidth + 16)

        // Get percentage change
        let percentageChange = null
        if (index > 0 && filteredData[index - 1]) {
            const dataKeyToUse =
                dataKey ||
                Object.keys(payload).find(
                    (key) => key !== "year" && payload[key] === value,
                )
            if (dataKeyToUse && filteredData[index - 1][dataKeyToUse]) {
                percentageChange = calculatePercentageChange(
                    value,
                    filteredData[index - 1][dataKeyToUse],
                )
            }
        }

        // Adjust colors based on data type
        const fillColor = isTarget ? "#eff6ff" : "#fff7ed"
        const strokeColor = isTarget ? "#2563eb" : "#f97316"
        const textColor = isTarget ? "#1e40af" : "#9a3412"

        return (
            <g>
                <rect
                    x={labelX - rectWidth / 2}
                    y={labelY}
                    width={rectWidth}
                    height={percentageChange !== null ? 35 : 22}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={1}
                    rx={radius}
                    ry={radius}
                    opacity={0.95}
                />
                <text
                    x={labelX}
                    y={labelY + (percentageChange !== null ? 11 : 14)}
                    fill={textColor}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="12"
                    fontWeight="bold"
                >
                    {formattedValue}
                </text>
                {percentageChange !== null && (
                    <text
                        x={labelX}
                        y={labelY + 26}
                        fill={percentageChange >= 0 ? "#16a34a" : "#dc2626"}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="11"
                        fontWeight="bold"
                    >
                        {percentageChange >= 0 ? "↗" : "↘"}{" "}
                        {Math.abs(percentageChange).toFixed(1)}%
                    </text>
                )}
            </g>
        )
    }

    // Custom Dot component for Line Chart
    const CustomDot = (props) => {
        const { cx, cy, payload, dataKey, value, index } = props
        if (!value) return null

        const formattedValue = formatCurrencyForLabel(value)
        const textWidth = formattedValue.length * 7
        const rectWidth = Math.max(80, textWidth + 16)

        // Get percentage change
        let percentageChange = null
        if (
            index > 0 &&
            filteredData[index - 1] &&
            filteredData[index - 1][dataKey]
        ) {
            percentageChange = calculatePercentageChange(
                value,
                filteredData[index - 1][dataKey],
            )
        }

        // Determine if this is a target data point
        const isTarget = dataKey && dataKey.includes("Target")

        // Adjust position based on whether it's target or actual data
        // Target labels will be positioned above, actual labels below
        // Reduced offset values to prevent labels from being cut off
        const labelYOffset = percentageChange !== null ? 35 : 25

        // Adjust circle color based on data type
        const circleColor = isTarget ? "#2563eb" : "#ea580c"
        const strokeColor = isTarget ? "#2563eb" : "#f97316"
        const textColor = isTarget ? "#1e40af" : "#9a3412"

        return (
            <g>
                <circle
                    cx={cx}
                    cy={cy}
                    r={4}
                    fill={circleColor}
                    stroke="#fff"
                    strokeWidth={2}
                />
                <rect
                    x={cx - rectWidth / 2}
                    y={cy - labelYOffset}
                    width={rectWidth}
                    height={percentageChange !== null ? 35 : 22}
                    fill={isTarget ? "#eff6ff" : "#fff7ed"}
                    stroke={strokeColor}
                    strokeWidth={1}
                    rx={8}
                    ry={8}
                    opacity={0.95}
                />
                <text
                    x={cx}
                    y={
                        cy -
                        labelYOffset +
                        (percentageChange !== null ? 14 : 13)
                    }
                    fill={textColor}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="12"
                    fontWeight="bold"
                >
                    {formattedValue}
                </text>
                {percentageChange !== null && (
                    <text
                        x={cx}
                        y={cy - labelYOffset + 28}
                        fill={percentageChange >= 0 ? "#16a34a" : "#dc2626"}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="11"
                        fontWeight="bold"
                    >
                        {percentageChange >= 0 ? "↗" : "↘"}{" "}
                        {Math.abs(percentageChange).toFixed(1)}%
                    </text>
                )}
            </g>
        )
    }


    const CustomTooltip = ({ active, payload, label, hideHidden }) => {
        if (!active || !payload || !payload.length) return null

        const entries = hideHidden
            ? payload.filter((p) => !p.name.includes("_hidden") && !p.name.includes("_bar"))
            : payload

        const realisasiEntry = entries.find((p) => !p.name.includes("Target"))
        const targetEntry = entries.find((p) => p.name.includes("Target"))

        const realisasi = realisasiEntry?.value
        const target = targetEntry?.value
        const pct = realisasi != null && target != null && target !== 0
            ? ((realisasi / target) * 100)
            : null

        // truncate to 2 decimal places without rounding
        const truncate2 = (num) => Math.trunc(num * 100) / 100

        return (
            <div style={{
                backgroundColor: "#fff7ed",
                border: "2px solid #f97316",
                borderRadius: "12px",
                boxShadow: "0 10px 25px rgba(249, 115, 22, 0.15)",
                padding: "10px 14px",
                fontSize: 13,
            }}>
                <p style={{ fontWeight: 700, marginBottom: 6 }}>{label}</p>
                {realisasiEntry && (
                    <p style={{ color: "#ea580c", margin: "2px 0" }}>
                        Realisasi : {formatCurrency(realisasi)}
                    </p>
                )}
                {targetEntry && (
                    <p style={{ color: "#3b82f6", margin: "2px 0" }}>
                        Target : {formatCurrency(target)}
                    </p>
                )}
                {pct !== null && (
                    <p style={{ color: pct >= 100 ? "#16a34a" : "#dc2626", margin: "6px 0 0", fontWeight: 600, borderTop: "1px solid #fed7aa", paddingTop: 4 }}>
                        Realisasi/Target : {truncate2(pct)}%
                    </p>
                )}
            </div>
        )
    }

    const renderChart = () => {
        const commonProps = {
            data: filteredData,
            margin: { top: 90, right: 80, left: 50, bottom: 30 },
        }

        switch (selectedChart) {
            case "line":
                return (
                    <LineChart {...commonProps}>
                        <defs>
                            <linearGradient
                                id="gridGradient"
                                x1="0"
                                y1="0"
                                x2="1"
                                y2="1"
                            >
                                <stop
                                    offset="0%"
                                    stopColor="#f97316"
                                    stopOpacity={0.1}
                                />
                                <stop
                                    offset="100%"
                                    stopColor="#ea580c"
                                    stopOpacity={0.05}
                                />
                            </linearGradient>
                        </defs>
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#fed7aa"
                            strokeOpacity={0.3}
                        />
                        <XAxis
                            dataKey="year"
                            tick={{
                                fill: "#9a3412",
                                fontSize: 12,
                                fontWeight: 500,
                            }}
                            axisLine={{ stroke: "#f97316" }}
                        />
                        <YAxis
                            label={{
                                value: "Miliar IDR",
                                angle: -90,
                                position: "insideLeft",
                                style: {
                                    textAnchor: "middle",
                                    fill: "#9a3412",
                                    fontWeight: 500,
                                },
                            }}
                            tick={{ fill: "#9a3412", fontSize: 12 }}
                            axisLine={{ stroke: "#f97316" }}
                        />
                        <Tooltip content={<CustomTooltip hideHidden={true} />} />
                        <Legend />
                        <Line
                            type="monotone"
                            dataKey={selectedMetric}
                            stroke="#ea580c"
                            strokeWidth={4}
                            dot={<CustomDot />}
                            name={`${displayMetric} (Realisasi)`}
                        />
                        {showTargetChart && (
                            <Line
                                type="monotone"
                                dataKey={`${selectedMetric} (Target)`}
                                stroke="#2563eb"
                                strokeWidth={4}
                                strokeDasharray="5 5"
                                dot={<CustomDot />}
                                name={`${displayMetric} (Target)`}
                            />
                        )}
                    </LineChart>
                )

            case "bar":
                return (
                    <BarChart {...commonProps}>
                        <defs>
                            <linearGradient
                                id="barGradient"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                            >
                                <stop offset="0%" stopColor="#f97316" />
                                <stop offset="100%" stopColor="#ea580c" />
                            </linearGradient>
                        </defs>
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#fed7aa"
                            strokeOpacity={0.3}
                        />
                        <XAxis
                            dataKey="year"
                            tick={{
                                fill: "#9a3412",
                                fontSize: 12,
                                fontWeight: 500,
                            }}
                            axisLine={{ stroke: "#f97316" }}
                        />
                        <YAxis
                            label={{
                                value: "Miliar IDR",
                                angle: -90,
                                position: "insideLeft",
                                style: {
                                    textAnchor: "middle",
                                    fill: "#9a3412",
                                    fontWeight: 500,
                                },
                            }}
                            tick={{ fill: "#9a3412", fontSize: 12 }}
                            axisLine={{ stroke: "#f97316" }}
                        />
                        <Tooltip content={<CustomTooltip hideHidden={false} />} />
                        <Legend />
                        <Bar
                            dataKey={selectedMetric}
                            fill="url(#barGradient)"
                            radius={[4, 4, 0, 0]}
                            name={`${displayMetric} (Realisasi)`}
                        >
                            <LabelList
                                dataKey={selectedMetric}
                                content={CustomBarLabel}
                            />
                        </Bar>
                        {showTargetChart && (
                            <Bar
                                dataKey={`${selectedMetric} (Target)`}
                                fill="#2563eb"
                                radius={[4, 4, 0, 0]}
                                name={`${displayMetric} (Target)`}
                            >
                                <LabelList
                                    dataKey={`${selectedMetric} (Target)`}
                                    content={CustomBarLabel}
                                />
                            </Bar>
                        )}
                    </BarChart>
                )

            case "composed":
                return (
                    <ComposedChart {...commonProps}>
                        <defs>
                            <linearGradient
                                id="barGradient"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                            >
                                <stop offset="0%" stopColor="#f97316" />
                                <stop offset="100%" stopColor="#ea580c" />
                            </linearGradient>
                            <linearGradient
                                id="gridGradient"
                                x1="0"
                                y1="0"
                                x2="1"
                                y2="1"
                            >
                                <stop
                                    offset="0%"
                                    stopColor="#f97316"
                                    stopOpacity={0.1}
                                />
                                <stop
                                    offset="100%"
                                    stopColor="#ea580c"
                                    stopOpacity={0.05}
                                />
                            </linearGradient>
                        </defs>
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#fed7aa"
                            strokeOpacity={0.3}
                        />
                        <XAxis
                            dataKey="year"
                            tick={{
                                fill: "#9a3412",
                                fontSize: 12,
                                fontWeight: 500,
                            }}
                            axisLine={{ stroke: "#f97316" }}
                        />
                        <YAxis
                            label={{
                                value: "Miliar IDR",
                                angle: -90,
                                position: "insideLeft",
                                style: {
                                    textAnchor: "middle",
                                    fill: "#9a3412",
                                    fontWeight: 500,
                                },
                            }}
                            tick={{ fill: "#9a3412", fontSize: 12 }}
                            axisLine={{ stroke: "#f97316" }}
                        />
                        <Tooltip content={<CustomTooltip hideHidden={true} />} />
                        <Legend />
                        <Bar
                            dataKey={selectedMetric}
                            fill="url(#barGradient)"
                            radius={[4, 4, 0, 0]}
                            fillOpacity={0.7}
                            name={`${selectedMetric}_hidden`}
                            legendType="none"
                        />
                        {showTargetChart && (
                            <Bar
                                dataKey={`${selectedMetric} (Target)`}
                                fill="#2563eb"
                                radius={[4, 4, 0, 0]}
                                fillOpacity={0.7}
                                name={`${selectedMetric} (Target)_hidden`}
                                legendType="none"
                            />
                        )}
                        <Line
                            type="monotone"
                            dataKey={selectedMetric}
                            stroke="#dc2626"
                            strokeWidth={4}
                            dot={<CustomDot />}
                            name={`${displayMetric} (Realisasi)`}
                        />
                        {showTargetChart && (
                            <Line
                                type="monotone"
                                dataKey={`${selectedMetric} (Target)`}
                                stroke="#2563eb"
                                strokeWidth={4}
                                strokeDasharray="5 5"
                                dot={<CustomDot />}
                                name={`${displayMetric} (Target)`}
                            />
                        )}
                    </ComposedChart>
                )

            default:
                return null
        }
    }

    if (currentPage === "kelola-data") {
        return (
            <DataManager
                rawData={rawData}
                targetData={targetData}
                setRawData={setRawData}
                setTargetData={setTargetData}
                onBack={() => setCurrentPage("dashboard")}
            />
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-3 md:p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6 md:mb-8 relative">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center h-32 w-64">
                            {/* <BarChart3 className="h-8 w-8 text-white" /> */}
                            <img src={LogoImage} alt="Logo" />
                        </div>
                        <h1 className="text-xl md:text-3xl lg:text-4xl font-bold text-orange-800 mb-2 leading-tight">
                            Dashboard Pendapatan Pajak BAPENDA
                        </h1>
                        <p className="text-sm font-bold md:text-lg text-orange-700 max-w-2xl mx-auto leading-relaxed">
                            Visualisasi Grafik Pendapatan Pajak Badan Pendapatan
                            Daerah Rokan Hilir Tahun 2020-2025.
                        </p>
                    </div>
                    <div className="absolute top-0 right-0 flex items-center gap-2">
                        <button
                            onClick={() => setCurrentPage("kelola-data")}
                            className="bg-white border-2 border-orange-300 text-orange-700 font-medium py-2 px-4 rounded-xl hover:bg-orange-50 transition-all duration-300 shadow-md hover:shadow-lg flex items-center"
                        >
                            <Database className="h-4 w-4 mr-2" />
                            Kelola Data
                        </button>
                        <button
                            onClick={handleLogout}
                            className="bg-gradient-to-r from-orange-500 to-amber-500 text-white font-medium py-2 px-4 rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all duration-300 shadow-md hover:shadow-lg flex items-center"
                        >
                            <Lock className="h-4 w-4 mr-2" />
                            Keluar
                        </button>
                    </div>
                </div>

                {/* Main Chart */}
                <div
                    className={
                        isChartFullscreen
                            ? "fixed inset-0 z-50 bg-white flex flex-col p-6 shadow-2xl"
                            : "bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-orange-200 p-6 md:p-8 mb-6 md:mb-8 hover:shadow-3xl transition-all duration-300"
                    }
                >
                    <div className="flex items-center justify-between mb-6 flex-shrink-0">
                        <div className="flex items-center">
                            <div className="w-1 h-8 bg-gradient-to-b from-orange-500 to-amber-500 rounded-full mr-4"></div>
                            <div>
                                <h2 className="text-sm md:text-base font-bold text-orange-800 leading-tight">
                                    Tren Pendapatan
                                </h2>
                                <p className="text-xs md:text-sm font-semibold text-orange-600 leading-tight">
                                    {displayMetric}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {/* Year range filter */}
                            <div className="flex items-center gap-1 bg-white border border-orange-200 rounded-lg px-2 py-1 shadow-sm hover:border-orange-300 transition-all duration-200 w-[142px] shrink-0">
                                <span className="text-orange-400 text-xs font-semibold whitespace-nowrap">
                                    📅
                                </span>
                                <select
                                    value={yearFrom}
                                    onChange={(e) => {
                                        const val = Number(e.target.value)
                                        setYearFrom(val)
                                        if (val > yearTo) setYearTo(val)
                                    }}
                                    className="appearance-none bg-transparent text-orange-800 text-xs font-medium outline-none cursor-pointer w-[36px] shrink-0"
                                >
                                    {allYears.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                                <span className="text-orange-300 text-xs">
                                    —
                                </span>
                                <select
                                    value={yearTo}
                                    onChange={(e) => {
                                        const val = Number(e.target.value)
                                        setYearTo(val)
                                        if (val < yearFrom) setYearFrom(val)
                                    }}
                                    className="appearance-none bg-transparent text-orange-800 text-xs font-medium outline-none cursor-pointer w-[36px] shrink-0"
                                >
                                    {allYears.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="relative flex items-center w-[152px] shrink-0">
                                <select
                                    value={selectedChart}
                                    onChange={(e) =>
                                        setSelectedChart(e.target.value)
                                    }
                                    className="appearance-none w-full pl-3 pr-6 py-1 bg-white border border-orange-200 rounded-lg text-orange-800 text-xs font-medium outline-none focus:border-orange-400 transition-all duration-200 cursor-pointer shadow-sm hover:border-orange-300"
                                >
                                    <option value="line">
                                        📈 Grafik Garis
                                    </option>
                                    <option value="bar">
                                        📊 Grafik Batang
                                    </option>
                                    <option value="composed">
                                        📈📊 Grafik Gabungan
                                    </option>
                                </select>
                                <ChevronDown className="absolute right-1.5 h-3 w-3 text-orange-400 pointer-events-none" />
                            </div>
                            {/* Kelompok filter */}
                            <div className="relative flex items-center w-[162px] shrink-0">
                                <select
                                    value={filterKelompok}
                                    onChange={(e) => {
                                        const val = e.target.value
                                        setFilterKelompok(val)
                                        setFilterOPD("Semua")
                                        setSelectedMetric(
                                            val !== "Semua"
                                                ? `${TOTAL_PREFIX}${val}`
                                                : "PENDAPATAN PAD",
                                        )
                                    }}
                                    className="appearance-none w-full pl-3 pr-6 py-1 bg-white border border-orange-200 rounded-lg text-orange-800 text-xs font-medium outline-none focus:border-orange-400 transition-all duration-200 cursor-pointer shadow-sm hover:border-orange-300"
                                >
                                    <option value="Semua">
                                        🗂 Semua Kelompok
                                    </option>
                                    {KELOMPOK_LIST.map((k) => (
                                        <option key={k} value={k}>
                                            {k}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-1.5 h-3 w-3 text-orange-400 pointer-events-none" />
                            </div>
                            {/* OPD filter */}
                            <div className="relative flex items-center w-[152px] shrink-0">
                                <select
                                    value={filterOPD}
                                    onChange={(e) => {
                                        setFilterOPD(e.target.value)
                                        setSelectedMetric("PENDAPATAN PAD")
                                    }}
                                    className="appearance-none w-full pl-3 pr-6 py-1 bg-white border border-orange-200 rounded-lg text-orange-800 text-xs font-medium outline-none focus:border-orange-400 transition-all duration-200 cursor-pointer shadow-sm hover:border-orange-300"
                                >
                                    <option value="Semua">🏢 Semua OPD</option>
                                    {allOPDs.map((o) => (
                                        <option key={o} value={o}>
                                            {o}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-1.5 h-3 w-3 text-orange-400 pointer-events-none" />
                            </div>
                            {/* Metric filter */}
                            <div className="relative flex items-center w-[182px] shrink-0">
                                <select
                                    value={selectedMetric}
                                    onChange={(e) =>
                                        setSelectedMetric(e.target.value)
                                    }
                                    className="appearance-none w-full pl-3 pr-6 py-1 bg-white border border-orange-200 rounded-lg text-orange-800 text-xs font-medium outline-none focus:border-orange-400 transition-all duration-200 cursor-pointer shadow-sm hover:border-orange-300"
                                >
                                    {availableMetrics.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat.startsWith(TOTAL_PREFIX)
                                                ? `[Total] ${cat.slice(TOTAL_PREFIX.length)}`
                                                : cat}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-1.5 h-3 w-3 text-orange-400 pointer-events-none" />
                            </div>
                            <button
                                onClick={() =>
                                    setShowTargetChart(!showTargetChart)
                                }
                                className="flex items-center justify-center px-3 py-1 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-all duration-200 shadow-sm"
                            >
                                <div
                                    className="w-2 h-2 rounded-full mr-1.5"
                                    style={{
                                        backgroundColor: showTargetChart
                                            ? "#2563eb"
                                            : "#e2e8f0",
                                    }}
                                ></div>
                                <span className="text-xs font-medium text-blue-800">
                                    {showTargetChart ? " Target" : " Target"}
                                </span>
                            </button>
                            <button
                                onClick={() =>
                                    setIsChartFullscreen(!isChartFullscreen)
                                }
                                title={
                                    isChartFullscreen
                                        ? "Keluar Layar Penuh"
                                        : "Layar Penuh"
                                }
                                className="flex items-center justify-center p-1.5 bg-white border border-orange-200 rounded-lg hover:bg-orange-50 transition-all duration-200 shadow-sm"
                            >
                                {isChartFullscreen ? (
                                    <Minimize2 className="h-4 w-4 text-orange-600" />
                                ) : (
                                    <Maximize2 className="h-4 w-4 text-orange-600" />
                                )}
                            </button>
                        </div>
                    </div>
                    <div
                        className={
                            isChartFullscreen
                                ? "flex-1 min-h-0"
                                : "h-64 sm:h-80 md:h-96 lg:h-[500px] xl:h-[600px] rounded-xl overflow-visible relative"
                        }
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            {renderChart()}
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Data Table - Actual */}
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-orange-200 overflow-hidden hover:shadow-3xl transition-all duration-300 mb-6 md:mb-8">
                    <div className="px-6 md:px-8 py-6 bg-gradient-to-r from-orange-100 to-amber-100 border-b border-orange-200">
                        <div className="flex items-center">
                            <div className="w-1 h-6 bg-gradient-to-b from-orange-500 to-amber-500 rounded-full mr-4"></div>
                            <h2 className="text-xl md:text-3xl font-bold text-orange-800">
                                Data Realisasi
                            </h2>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead className="bg-gradient-to-r from-orange-50 to-amber-50">
                                <tr>
                                    <th className="px-4 md:px-6 py-4 text-left text-xs md:text-sm font-bold text-orange-800 uppercase tracking-wider border-b-2 border-orange-200">
                                        Kategori
                                    </th>
                                    {[
                                        2020, 2021, 2022, 2023, 2024, 2025,
                                        2026,
                                    ].map((year) => (
                                        <th
                                            key={year}
                                            className="px-4 md:px-6 py-4 text-left text-xs md:text-sm font-bold text-orange-800 uppercase tracking-wider border-b-2 border-orange-200"
                                        >
                                            {year}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-orange-100">
                                {rawData.map((row, index) => (
                                    <tr
                                        key={index}
                                        className={`${
                                            index % 2 === 0
                                                ? "bg-white"
                                                : "bg-orange-50"
                                        } hover:bg-orange-100 transition-colors duration-200`}
                                    >
                                        <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-semibold text-orange-900 break-words">
                                            {row.category}
                                        </td>
                                        {[
                                            2020, 2021, 2022, 2023, 2024, 2025,
                                            2026,
                                        ].map((year, yearIndex) => (
                                            <td
                                                key={year}
                                                className="px-4 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-orange-700 font-medium"
                                            >
                                                {formatCurrency(
                                                    row[year] / 1000000000,
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Data Table - Target */}
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-blue-200 overflow-hidden hover:shadow-3xl transition-all duration-300">
                    <div className="px-6 md:px-8 py-6 bg-gradient-to-r from-blue-100 to-indigo-100 border-b border-blue-200">
                        <div className="flex items-center">
                            <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-indigo-500 rounded-full mr-4"></div>
                            <h2 className="text-xl md:text-3xl font-bold text-blue-800">
                                Data Target
                            </h2>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                                <tr>
                                    <th className="px-4 md:px-6 py-4 text-left text-xs md:text-sm font-bold text-blue-800 uppercase tracking-wider border-b-2 border-blue-200">
                                        Kategori
                                    </th>
                                    {[
                                        2020, 2021, 2022, 2023, 2024, 2025,
                                        2026,
                                    ].map((year) => (
                                        <th
                                            key={year}
                                            className="px-4 md:px-6 py-4 text-left text-xs md:text-sm font-bold text-blue-800 uppercase tracking-wider border-b-2 border-blue-200"
                                        >
                                            {year}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-blue-100">
                                {targetData.map((row, index) => (
                                    <tr
                                        key={index}
                                        className={`${
                                            index % 2 === 0
                                                ? "bg-white"
                                                : "bg-blue-50"
                                        } hover:bg-blue-100 transition-colors duration-200`}
                                    >
                                        <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-semibold text-blue-900 break-words">
                                            {row.category}
                                        </td>
                                        {[
                                            2020, 2021, 2022, 2023, 2024, 2025,
                                            2026,
                                        ].map((year, yearIndex) => (
                                            <td
                                                key={year}
                                                className="px-4 md:px-6 py-4 whitespace-nowrap text-xs md:text-sm text-blue-700 font-medium"
                                            >
                                                {formatCurrency(
                                                    row[year] / 1000000000,
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-8 text-center">
                    <p className="text-orange-600 text-sm">
                        © 2025 Badan Pendapatan Daerah Kab. Rokan Hilir
                    </p>
                </div>
            </div>
            <Analytics />
        </div>
    )
}

const App = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const SESSION_TIMEOUT = 30 * 60 * 1000 // 30 menit dalam milidetik

    // Fungsi untuk mengatur timeout otomatis
    const setupSessionTimeout = () => {
        // Simpan waktu login saat ini
        const loginTime = new Date().getTime()
        localStorage.setItem("loginTime", loginTime.toString())

        // Atur timer untuk logout otomatis
        const timeoutId = setTimeout(() => {
            handleSessionTimeout()
        }, SESSION_TIMEOUT)

        // Simpan ID timer untuk dibersihkan nanti jika diperlukan
        return timeoutId
    }

    // Fungsi untuk menangani timeout sesi
    const handleSessionTimeout = () => {
        localStorage.removeItem("authenticated")
        localStorage.removeItem("loginTime")
        setIsAuthenticated(false)
        alert("Sesi Anda telah berakhir. Silakan login kembali.")
    }

    // Fungsi untuk memeriksa apakah sesi masih valid
    const checkSessionValidity = () => {
        const loginTime = localStorage.getItem("loginTime")
        if (loginTime) {
            const currentTime = new Date().getTime()
            const elapsedTime = currentTime - parseInt(loginTime)

            if (elapsedTime > SESSION_TIMEOUT) {
                handleSessionTimeout()
                return false
            }
            return true
        }
        return false
    }

    // Fungsi untuk menangani autentikasi
    const handleAuthenticate = (status) => {
        setIsAuthenticated(status)
        if (status) {
            setupSessionTimeout()
        }
    }

    useEffect(() => {
        // Cek apakah pengguna sudah terotentikasi sebelumnya
        const authStatus = localStorage.getItem("authenticated")

        if (authStatus === "true" && checkSessionValidity()) {
            setIsAuthenticated(true)

            // Reset timer saat halaman dimuat ulang
            const timeoutId = setupSessionTimeout()

            // Bersihkan timer saat komponen unmount
            return () => clearTimeout(timeoutId)
        }
    }, [])

    // Tambahkan event listener untuk aktivitas pengguna
    useEffect(() => {
        if (isAuthenticated) {
            // Fungsi untuk mereset timer saat ada aktivitas
            const resetTimer = () => {
                if (checkSessionValidity()) {
                    // Update waktu login
                    const loginTime = new Date().getTime()
                    localStorage.setItem("loginTime", loginTime.toString())
                }
            }

            // Tambahkan event listener untuk berbagai aktivitas pengguna
            window.addEventListener("mousemove", resetTimer)
            window.addEventListener("keypress", resetTimer)
            window.addEventListener("click", resetTimer)
            window.addEventListener("scroll", resetTimer)

            // Bersihkan event listener saat komponen unmount
            return () => {
                window.removeEventListener("mousemove", resetTimer)
                window.removeEventListener("keypress", resetTimer)
                window.removeEventListener("click", resetTimer)
                window.removeEventListener("scroll", resetTimer)
            }
        }
    }, [isAuthenticated])

    return isAuthenticated ? (
        <TaxRevenueDashboard onLogout={setIsAuthenticated} />
    ) : (
        <AuthScreen onAuthenticate={handleAuthenticate} />
    )
}

export default App
