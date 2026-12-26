"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Zap,
  Activity,
  Gauge,
  Power,
  Fan,
  Flame,
  BatteryCharging,
  Cpu,
  Wifi,
  WifiOff,
  Radio,
  Server,
  Eye,
  EyeOff,
  Trash2,
  Waves,
  Compass,
  Coins,
  Leaf,
  ShieldCheck,
  AlertTriangle,
  Download,
  Timer,
  FileSpreadsheet,
  Building2,
  ArrowRight,
  Volume2,
  VolumeX,
  Printer,
  Clock,
  AlertOctagon,
  RefreshCw,
  GitBranch,
  Network,
  ChevronRight,
  CheckCircle2,
  Sliders,
  Sparkles,
} from "lucide-react";

import ScenarioTestbench, { TEST_SCENARIOS } from "@/components/ScenarioTestbench";
import GridvibeCopilot from "@/components/GridvibeCopilot";
import HarmonicAnalyzer, { HarmonicsTelemetry } from "@/components/HarmonicAnalyzer";
import PredictiveMaintenanceRUL from "@/components/PredictiveMaintenanceRUL";
import EnergyAuditModal from "@/components/EnergyAuditModal";

// Permanent Render Cloud Backend Endpoints
const API_URL = "https://nilm-backend.onrender.com/api/status";
const CONTROL_API_URL = "https://nilm-backend.onrender.com/api/control";
const SOURCE_API_URL = "https://nilm-backend.onrender.com/api/source";

export type TelemetrySource = "wokwi" | "hardware";
export type ConnectionState = "connecting" | "waking_server" | "live" | "stale" | "offline" | "error";

export interface SourceChannelSummary {
  device_id?: string;
  status?: string;
  mode?: string;
  last_seen?: string | null;
  total_current_a?: number;
  predicted_appliance?: string;
  breaker_status?: string;
}

export interface SourcesOverview {
  active_source?: string;
  wokwi?: SourceChannelSummary;
  hardware?: SourceChannelSummary;
}

export interface AuditRecord {
  id: number;
  timestamp: string;
  command_id: string;
  action: string;
  operator: string;
  status: string;
  breaker_status: string;
  execution_time_ms: number;
}

export interface EdgeNodeInfo {
  device_id?: string;
  status?: string;
  mode?: string;
  firmware?: string;
  last_seen?: string;
  free_heap_bytes?: number;
}

// Response interface from the NILM backend
interface ApplianceDetail {
  state: "ON" | "IDLE" | "OFF" | string;
  current_rms_a: number;
  power_w: number;
}

interface IMUData {
  accel_x_g?: number;
  accel_y_g?: number;
  accel_z_g?: number;
  gyro_x_dps?: number;
  gyro_y_dps?: number;
  gyro_z_dps?: number;
  vibration_magnitude_g?: number;
}

interface MLInference {
  predicted_appliance?: string;
  confidence?: number;
  model?: string;
  last_inference_time?: string;
}

interface ToDTariff {
  rate_inr?: number;
  slot?: "PEAK" | "NORMAL" | "OFF-PEAK" | string;
  base_rate_inr?: number;
  peak_rate_inr?: number;
  off_peak_rate_inr?: number;
}

interface DutyCycleDetail {
  runtime_seconds?: number;
  runtime_str?: string;
  duty_cycle_pct?: number;
}

interface AnalyticsData {
  energy_kwh?: number;
  cost_inr?: number;
  tariff_rate_inr?: number;
  projected_monthly_inr?: number;
  carbon_kg?: number;
  carbon_g?: number;
  tod_tariff?: ToDTariff;
  potential_savings_hourly_inr?: number;
  duty_cycles?: Record<string, DutyCycleDetail>;
  peak_demand_w?: number;
}

interface PredictiveMaintenanceData {
  health_score?: number;
  anomaly_status?: string;
  bearing_fault?: boolean;
  vibration_severity?: string;
}

interface EdgeBenchmarkData {
  inference_latency_us?: number;
  free_heap_kb?: number;
  ram_usage_kb?: number;
  flash_usage_kb?: number;
  hardware?: string;
  execution_location?: string;
}

interface RecentEvent {
  id: number;
  timestamp: string;
  appliance: string;
  current_a: number;
  delta_i_a: number;
  power_w: number;
  vibration_g: number;
  latency_us: number;
  status: string;
  health_status: string;
}

interface BackendStatus {
  timestamp?: string;
  simulation_mode?: boolean;
  active_source?: string;
  sources?: SourcesOverview;
  mode?: string;
  edge_node?: EdgeNodeInfo;
  breaker_status?: "ARMED" | "TRIPPED" | string;
  peak_demand_kw?: number;
  tod_tariff?: ToDTariff;
  duty_cycles?: Record<string, DutyCycleDetail>;
  voltage_v?: number;
  total_current_a?: number;
  delta_i_a?: number;
  total_power_w?: number;
  imu?: IMUData;
  harmonics?: HarmonicsTelemetry;
  ml_inference?: MLInference;
  analytics?: AnalyticsData;
  predictive_maintenance?: PredictiveMaintenanceData;
  edge_benchmark?: EdgeBenchmarkData;
  recent_events?: RecentEvent[];
  recent_audits?: AuditRecord[];
  appliance_states?: Record<string, string>;
  appliances?: Record<string, ApplianceDetail>;
}

interface CustomTooltipProps {
  active?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload?: readonly any[];
  label?: string | number;
}

// Custom Tooltip for Recharts (Industrial Precision SCADA style)
function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md">
        <p className="mb-2 text-xs font-semibold text-slate-400">Timestamp: {label}</p>
        <div className="space-y-1.5">
          {payload.map((entry, index) => (
            <div key={`tooltip-${index}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 font-medium" style={{ color: entry.color }}>
                <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-mono font-bold text-slate-100">
                {entry.value !== undefined ? `${Number(entry.value).toFixed(2)} A` : "--"}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

// Meta helper for appliance instrumentation, icons, trace line colors, and load types
function getApplianceMeta(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("fan")) {
    return {
      icon: Fan,
      color: "#38bdf8", // Precision Sky Blue for chart differentiation
      type: "Inductive Motor (BLDC)",
      spinOnActive: true,
      pulseOnActive: false,
      activeRing: "ring-sky-500/30",
      activeBorder: "border-sky-500/50",
      activeShadow: "shadow-[0_0_24px_rgba(56,189,248,0.20)]",
      activeIconBg: "bg-sky-500/15 text-sky-400 ring-sky-500/30",
    };
  }
  if (lower.includes("iron")) {
    return {
      icon: Flame,
      color: "#f59e0b", // Industrial Amber (Thermal heating load)
      type: "Resistive Thermal Heating",
      spinOnActive: false,
      pulseOnActive: true,
      activeRing: "ring-amber-500/30",
      activeBorder: "border-amber-500/50",
      activeShadow: "shadow-[0_0_24px_rgba(245,158,11,0.22)]",
      activeIconBg: "bg-amber-500/15 text-amber-400 ring-amber-500/30",
    };
  }
  if (lower.includes("charger") || lower.includes("phone")) {
    return {
      icon: BatteryCharging,
      color: "#94a3b8", // Precision Slate for electronic adapter
      type: "GaN SMPS Fast Adapter",
      spinOnActive: false,
      pulseOnActive: true,
      activeRing: "ring-slate-400/30",
      activeBorder: "border-slate-400/50",
      activeShadow: "shadow-[0_0_20px_rgba(148,163,184,0.18)]",
      activeIconBg: "bg-slate-500/15 text-slate-300 ring-slate-400/30",
    };
  }
  if (lower.includes("refrigerator") || lower.includes("fridge")) {
    return {
      icon: Cpu,
      color: "#06b6d4", // Cyan
      type: "Compressor Duty Cycle",
      spinOnActive: false,
      pulseOnActive: false,
      activeRing: "ring-cyan-500/30",
      activeBorder: "border-cyan-500/50",
      activeShadow: "shadow-[0_0_20px_rgba(6,182,212,0.20)]",
      activeIconBg: "bg-cyan-500/15 text-cyan-400 ring-cyan-500/30",
    };
  }
  if (lower.includes("air conditioner") || lower.includes("ac")) {
    return {
      icon: Activity,
      color: "#3b82f6", // Cobalt Blue
      type: "Heavy Cooling Compressor",
      spinOnActive: false,
      pulseOnActive: false,
      activeRing: "ring-blue-500/30",
      activeBorder: "border-blue-500/50",
      activeShadow: "shadow-[0_0_20px_rgba(59,130,246,0.20)]",
      activeIconBg: "bg-blue-500/15 text-blue-400 ring-blue-500/30",
    };
  }
  if (lower.includes("microwave")) {
    return {
      icon: Power,
      color: "#eab308", // Industrial Yellow
      type: "Magnetron Pulse Load",
      spinOnActive: false,
      pulseOnActive: false,
      activeRing: "ring-yellow-500/30",
      activeBorder: "border-yellow-500/50",
      activeShadow: "shadow-[0_0_20px_rgba(234,179,8,0.20)]",
      activeIconBg: "bg-yellow-500/15 text-yellow-400 ring-yellow-500/30",
    };
  }
  return {
    icon: Zap,
    color: "#64748b", // Neutral Slate
    type: "Disaggregated Load Channel",
    spinOnActive: false,
    pulseOnActive: false,
    activeRing: "ring-blue-500/30",
    activeBorder: "border-blue-500/50",
    activeShadow: "shadow-[0_0_20px_rgba(59,130,246,0.18)]",
    activeIconBg: "bg-blue-500/15 text-blue-400 ring-blue-500/30",
  };
}


// =====================================================================
// AEROSPACE MISSION CONTROL RADIAL INSTRUMENT GAUGE
// =====================================================================
interface RadialGaugeProps {
  value: number;
  min?: number;
  max?: number;
  unit: string;
  label: string;
  color?: string;
  glowColor?: string;
  nominal?: string | null;
  size?: number;
}

function RadialGauge({
  value,
  min = 0,
  max = 100,
  unit,
  label,
  color = "#06b6d4",
  glowColor = "rgba(6, 182, 212, 0.4)",
  nominal = null,
  size = 110,
}: RadialGaugeProps) {
  const clampVal = Math.min(max, Math.max(min, value));
  const pct = (clampVal - min) / (max - min);
  const r = 40;
  const c = 2 * Math.PI * r; // ~251.32
  const arcLen = c * (220 / 360); // ~153.58
  const offset = arcLen * (1 - pct);

  return (
    <div className="flex flex-col items-center justify-between p-3.5 rounded-2xl bg-gradient-to-b from-slate-900/90 via-slate-950/95 to-slate-950 border border-slate-800/90 shadow-[0_0_25px_-5px_rgba(15,23,42,0.9)] backdrop-blur-xl relative overflow-hidden group hover:border-slate-700 transition-all">
      {/* Top Specular Neon Highlight */}
      <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />

      <div className="flex items-center justify-between w-full text-[10px] font-mono text-slate-400 mb-1">
        <span className="font-bold tracking-wider uppercase text-slate-500">{label}</span>
        {nominal && <span className="text-[9px] text-cyan-400/80">{nominal}</span>}
      </div>

      <div className="relative my-1" style={{ width: size, height: size * 0.82 }}>
        <svg viewBox="0 0 100 85" className="w-full h-full overflow-visible">
          {/* Background track */}
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#1e293b"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${c}`}
            strokeDashoffset="0"
            transform="rotate(160 50 50)"
          />
          {/* Active colored arc with glow */}
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${c}`}
            strokeDashoffset={offset}
            transform="rotate(160 50 50)"
            style={{
              transition: "stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.4s ease",
              filter: `drop-shadow(0 0 6px ${glowColor})`,
            }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
          <div className="font-mono tabular-nums text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-md">
            {value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)}
          </div>
          <div className="text-[9px] font-mono font-extrabold uppercase tracking-widest text-slate-400 -mt-0.5">
            {unit}
          </div>
        </div>
      </div>

      {/* Range Scale Indicators */}
      <div className="flex items-center justify-between w-full text-[9px] font-mono text-slate-500 px-1 pt-1 border-t border-slate-800/60">
        <span>{min}</span>
        <span className="text-slate-400 font-semibold">{Math.round(pct * 100)}% load</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

// =====================================================================
// SKEUOMORPHIC 3D INDUSTRIAL MASTER CONTACTOR SWITCHGEAR
// =====================================================================
function MasterContactorSwitch({
  status,
  isControlling,
  onToggle,
}: {
  status: string;
  isControlling: boolean;
  onToggle: () => void;
}) {
  const isTripped = status === "TRIPPED";

  return (
    <div
      onClick={onToggle}
      className={`relative cursor-pointer select-none rounded-2xl border p-4 transition-all duration-300 shadow-2xl overflow-hidden group hover:scale-[1.01] ${
        isTripped
          ? "border-rose-500/80 bg-gradient-to-b from-rose-950/40 via-slate-950 to-slate-950 ring-2 ring-rose-500/30 shadow-[0_0_35px_rgba(244,63,94,0.3)]"
          : "border-emerald-500/60 bg-gradient-to-b from-emerald-950/30 via-slate-950 to-slate-950 ring-1 ring-emerald-500/25 shadow-[0_0_35px_rgba(16,185,129,0.2)] hover:border-emerald-400"
      }`}
    >
      {/* Top Warning Strip */}
      <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isTripped ? "animate-ping bg-rose-400" : "bg-emerald-400"
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isTripped ? "bg-rose-500" : "bg-emerald-500"
              }`}
            />
          </span>
          <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-slate-300">
            SOLID-STATE CONTACTOR (GPIO 2)
          </span>
        </div>
        <span
          className={`px-2 py-0.5 rounded text-[9px] font-mono font-extrabold uppercase tracking-wider ${
            isTripped
              ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40 animate-pulse"
              : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30"
          }`}
        >
          {isTripped ? "AIR GAP ISOLATION" : "GRID ENERGIZED"}
        </span>
      </div>

      {/* Main Switch Cockpit */}
      <div className="flex items-center justify-between gap-4">
        {/* Schematic Circuit Contact */}
        <div className="flex flex-col">
          <span className="text-xs font-bold text-white tracking-wide">
            {isTripped ? "Mains Disconnected (Load Shed)" : "Mains Circuit Closed (230V AC)"}
          </span>
          <span className="text-[10px] text-slate-400 font-mono mt-0.5">
            {isTripped ? "Remote trip issued to ESP32 optocoupler" : "Normal telemetry pass-through"}
          </span>
          <div className="mt-2.5 font-mono text-[11px] px-2.5 py-1 rounded-lg bg-black/70 border border-slate-800/90 w-fit shadow-inner">
            {isTripped ? (
              <span className="text-rose-400 font-bold tracking-widest">GRID ─● / ●─ BRANCHES (0V)</span>
            ) : (
              <span className="text-emerald-400 font-bold tracking-widest">GRID ─●══●─ BRANCHES (230V)</span>
            )}
          </div>
        </div>

        {/* 3D Physical Throw Handle / Lever */}
        <div className="relative flex flex-col items-center shrink-0">
          <div
            className={`w-14 h-24 rounded-xl border-2 p-1.5 flex flex-col justify-between transition-all duration-300 shadow-inner ${
              isTripped
                ? "border-rose-600 bg-slate-950 shadow-rose-950/60 ring-2 ring-rose-500/20"
                : "border-slate-700 bg-slate-900/90 shadow-black ring-1 ring-white/10"
            }`}
          >
            {/* Upper Position (Closed) */}
            <div
              className={`w-full h-9 rounded-lg font-mono text-[9px] font-bold flex items-center justify-center transition-all duration-300 ${
                !isTripped
                  ? "bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-500/40"
                  : "bg-slate-800/40 text-slate-600"
              }`}
            >
              {!isTripped && "ON"}
            </div>

            {/* Lower Position (Tripped) */}
            <div
              className={`w-full h-9 rounded-lg font-mono text-[9px] font-bold flex items-center justify-center transition-all duration-300 ${
                isTripped
                  ? "bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-lg shadow-rose-500/40"
                  : "bg-slate-800/40 text-slate-600"
              }`}
            >
              {isTripped && "TRIP"}
            </div>
          </div>
          <span className="text-[9px] font-mono text-slate-400 mt-1 uppercase font-semibold">
            {isControlling ? "Switching..." : "Click to Throw"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const [viewMode, setViewMode] = useState<"office" | "engineering">("office");
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [statusMode, setStatusMode] = useState<string>("Connecting...");
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [packetFlash, setPacketFlash] = useState<boolean>(false);
  const [wakingElapsed, setWakingElapsed] = useState<number>(0);
  const [edgeNode, setEdgeNode] = useState<EdgeNodeInfo>({ status: "ONLINE", mode: "WOKWI_SIMULATION" });
  const [activeSource, setActiveSource] = useState<TelemetrySource>("wokwi");
  const [sourcesOverview, setSourcesOverview] = useState<SourcesOverview>({
    active_source: "wokwi",
    wokwi: { status: "OFFLINE", device_id: "esp32-wokwi-01" },
    hardware: { status: "OFFLINE", device_id: "esp32-hardware-01" },
  });
  const [recentAudits, setRecentAudits] = useState<AuditRecord[]>([]);

  // Advanced Software Features: Testbench, Copilot, DSO FFT/Waveform, ISO 50001 Audit
  const [isTestbenchOpen, setIsTestbenchOpen] = useState(false);
  const [activeScenarioKey, setActiveScenarioKey] = useState<string | null>(null);
  const activeScenarioKeyRef = useRef<string | null>(null);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [dsoTab, setDsoTab] = useState<"waveform" | "fft">("waveform");
  const [engTab, setEngTab] = useState<"sld" | "dso" | "ml" | "audit">("sld");

  // Remote Load Shedding Confirmation Modal
  const [showTripModal, setShowTripModal] = useState<boolean>(false);
  const [tripAction, setTripAction] = useState<"TRIP" | "RESET">("TRIP");
  const [operatorName, setOperatorName] = useState<string>("Pushkal (Lead)");
  const [authToken, setAuthToken] = useState<string>("");

  // Live Metrics
  const [voltage, setVoltage] = useState(230.0);
  const [totalCurrent, setTotalCurrent] = useState(0.0);
  const [totalPower, setTotalPower] = useState(0.0);
  const [breakerStatus, setBreakerStatus] = useState<string>("ARMED");
  const [isControlling, setIsControlling] = useState<boolean>(false);
  const [peakDemandKw, setPeakDemandKw] = useState<number>(0.0);
  const [todTariff, setTodTariff] = useState<ToDTariff>({
    rate_inr: 7.50,
    slot: "NORMAL",
    base_rate_inr: 7.50,
    peak_rate_inr: 10.00,
    off_peak_rate_inr: 5.00,
  });
  const [dutyCycles, setDutyCycles] = useState<Record<string, DutyCycleDetail>>({
    "Ceiling Fan": { runtime_seconds: 0, runtime_str: "0m 0s", duty_cycle_pct: 0 },
    "Electric Iron": { runtime_seconds: 0, runtime_str: "0m 0s", duty_cycle_pct: 0 },
    "Fast Charger": { runtime_seconds: 0, runtime_str: "0m 0s", duty_cycle_pct: 0 },
  });

  const [appliances, setAppliances] = useState<Record<string, ApplianceDetail>>({});
  const [imu, setImu] = useState<IMUData>({
    accel_x_g: 0.0,
    accel_y_g: 0.0,
    accel_z_g: 1.0,
    gyro_x_dps: 0.0,
    gyro_y_dps: 0.0,
    gyro_z_dps: 0.0,
    vibration_magnitude_g: 1.0,
  });
  const [harmonics, setHarmonics] = useState<HarmonicsTelemetry>({
    source: "standby",
    thd_pct: 0.9,
    h1_pct: 100,
    h3_pct: 0.8,
    h5_pct: 0.4,
    h7_pct: 0.2,
    h9_pct: 0.1,
  });
  const [mlInference, setMlInference] = useState<MLInference>({
    predicted_appliance: "Standby",
    confidence: 1.0,
    model: "TinyML ESP32 (inference.h)",
  });
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    energy_kwh: 0.0,
    cost_inr: 0.0,
    tariff_rate_inr: 7.50,
    projected_monthly_inr: 0.0,
    carbon_kg: 0.0,
    carbon_g: 0.0,
    potential_savings_hourly_inr: 0.0,
  });
  const [maintenance, setMaintenance] = useState<PredictiveMaintenanceData>({
    health_score: 100,
    anomaly_status: "System Idle / Optimal",
    bearing_fault: false,
    vibration_severity: "Normal",
  });
  const [benchmark, setBenchmark] = useState<EdgeBenchmarkData>({
    inference_latency_us: 14,
    ram_usage_kb: 42.6,
    flash_usage_kb: 184.2,
    hardware: "ESP32 Xtensa 240MHz",
    execution_location: "Edge Node (Wokwi on-chip)",
  });
  const [events, setEvents] = useState<RecentEvent[]>([]);

  // Chart Telemetry Points & buffer (isolated per source so switching preserves history)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [chartData, setChartData] = useState<Array<Record<string, any>>>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chartBuffersRef = useRef<Record<TelemetrySource, Array<Record<string, any>>>>({
    wokwi: [],
    hardware: [],
  });
  const lastSeenTimestampRef = useRef<Record<TelemetrySource, string>>({
    wokwi: "",
    hardware: "",
  });
  const [bufferSeconds, setBufferSeconds] = useState(30);

  // Hidden traces
  const [hiddenLines, setHiddenLines] = useState<Record<string, boolean>>({});

  // Audio Alerts & Mute state (Web Audio API)
  const [alarmMuted, setAlarmMuted] = useState(false);
  const alarmMutedRef = useRef(false);
  const lastAlarmTimeRef = useRef<number>(0);

  useEffect(() => {
    alarmMutedRef.current = alarmMuted;
  }, [alarmMuted]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Web Audio API Synthesizer: zero mp3 files, zero dependencies
  const playAlertTone = (frequency: number = 880, durationMs: number = 320) => {
    if (alarmMutedRef.current) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      // Silently ignore browser autoplay restriction before user interaction
    }
  };

  // --------------------------------------------------------------------------
  // Polling Hook: 6-State Connection FSM with Dual-Source Channel Isolation
  // --------------------------------------------------------------------------
  useEffect(() => {
    let isMounted = true;
    let failureStreak = 0;
    let wakeSecondsCounter = 0;
    const currentSource = activeSource;

    const fetchStatus = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const res = await fetch(`${API_URL}?source=${currentSource}`, {
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          throw new Error(`Server responded with HTTP ${res.status}`);
        }

        const data: BackendStatus = await res.json();
        if (!isMounted) return;

        failureStreak = 0;
        wakeSecondsCounter = 0;
        setWakingElapsed(0);
        setIsConnected(true);

        if (data.sources) {
          setSourcesOverview(data.sources);
        }

        if (activeScenarioKeyRef.current) {
          // Virtual Scenario Injection active: keep injected electrical & IMU telemetry untouched
          return;
        }

        const rawTimestamp = data.timestamp || "";
        const nowMs = Date.now();
        const packetAgeMs = rawTimestamp ? nowMs - new Date(rawTimestamp).getTime() : 999999;
        const sourceLabel = currentSource === "hardware" ? "Hardware" : "Wokwi";

        if (data.edge_node?.status === "OFFLINE" || !rawTimestamp) {
          setConnectionState("offline");
          setStatusMode(`${sourceLabel} Standby`);
        } else if (packetAgeMs < 20000) {
          setConnectionState("live");
          setStatusMode(`Live • ${sourceLabel}`);
        } else if (packetAgeMs < 60000) {
          setConnectionState("stale");
          setStatusMode(`${sourceLabel} Stale (>20s)`);
        } else {
          setConnectionState("offline");
          setStatusMode(`${sourceLabel} Quiescent`);
        }

        if (data.edge_node) {
          setEdgeNode(data.edge_node);
        }
        if (data.recent_audits) {
          setRecentAudits(data.recent_audits);
        }

        const timeStr = rawTimestamp
          ? new Date(rawTimestamp).toLocaleTimeString()
          : new Date().toLocaleTimeString();

        const v = data.voltage_v ?? 230.0;
        const i = data.total_current_a ?? 0.0;
        const p = data.total_power_w ?? Number((v * i).toFixed(1));

        setVoltage(v);
        setTotalCurrent(i);
        setTotalPower(p);
        setLastUpdated(timeStr);

        if (data.breaker_status) {
          setBreakerStatus(data.breaker_status);
        }
        if (data.peak_demand_kw !== undefined) {
          setPeakDemandKw(data.peak_demand_kw);
        }
        if (data.tod_tariff) {
          setTodTariff(data.tod_tariff);
        }
        if (data.duty_cycles) {
          setDutyCycles(data.duty_cycles);
        }

        const appData = data.appliances ?? {};
        setAppliances(appData);

        if (data.imu) {
          setImu(data.imu);
        }
        if (data.harmonics) {
          setHarmonics(data.harmonics);
        }
        if (data.ml_inference) {
          setMlInference(data.ml_inference);
        }
        if (data.analytics) {
          setAnalytics(data.analytics);
        }
        if (data.predictive_maintenance) {
          setMaintenance(data.predictive_maintenance);

          // Audio Warning trigger for Bearing Faults or Unattended Iron
          const isIronOn = appData["Electric Iron"]?.state === "ON";
          const hasBearingFault = data.predictive_maintenance.bearing_fault === true;
          const now = Date.now();

          if ((hasBearingFault || (isIronOn && (data.total_current_a ?? 0) > 4.5)) && now - lastAlarmTimeRef.current > 7500) {
            lastAlarmTimeRef.current = now;
            playAlertTone(hasBearingFault ? 720 : 880, 360);
          }
        }
        if (data.edge_benchmark) {
          setBenchmark(data.edge_benchmark);
        }
        setEvents(data.recent_events ?? []);

        // Only append to the selected source's live chart when a fresh packet arrives
        if (rawTimestamp && rawTimestamp !== lastSeenTimestampRef.current[currentSource]) {
          lastSeenTimestampRef.current[currentSource] = rawTimestamp;
          setPacketFlash(true);
          setTimeout(() => setPacketFlash(false), 350);

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const newPoint: Record<string, any> = {
            time: timeStr,
            total: i,
          };

          Object.entries(appData).forEach(([appName, detail]) => {
            newPoint[appName] = detail.current_rms_a ?? 0.0;
          });

          const updatedBuf = [...chartBuffersRef.current[currentSource], newPoint].slice(-bufferSeconds);
          chartBuffersRef.current[currentSource] = updatedBuf;
          setChartData(updatedBuf);
        }
      } catch {
        if (!isMounted) return;
        failureStreak++;
        setIsConnected(false);

        if (failureStreak >= 2 && failureStreak < 60) {
          setConnectionState("waking_server");
          wakeSecondsCounter += 1;
          setWakingElapsed(wakeSecondsCounter);
          setStatusMode(`Server Waking (${wakeSecondsCounter}s)`);
        } else if (failureStreak >= 60) {
          setConnectionState("error");
          setStatusMode("Backend Unreachable");
        } else {
          setConnectionState("connecting");
          setStatusMode("Connecting to Cloud...");
        }
      }
    };

    fetchStatus();
    const intervalId = setInterval(fetchStatus, 1000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [bufferSeconds, activeSource]);

  const handleSwitchSource = (nextSource: TelemetrySource) => {
    if (nextSource === activeSource) return;
    setActiveSource(nextSource);
    setChartData(chartBuffersRef.current[nextSource]);
    const nextSummary = nextSource === "hardware" ? sourcesOverview.hardware : sourcesOverview.wokwi;
    if (nextSummary?.status !== "ONLINE") {
      setConnectionState("offline");
      setStatusMode(nextSource === "hardware" ? "Hardware Standby" : "Wokwi Standby");
    } else {
      setConnectionState("live");
      setStatusMode(nextSource === "hardware" ? "Live • Hardware" : "Live • Wokwi");
    }
    // Keep backend default active_source synchronized in the background
    fetch(SOURCE_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: nextSource }),
    }).catch(() => {
      // Non-critical; dashboard already queries ?source= explicitly
    });
  };

  // Virtual Hardware Testbench Scenario Injector Handler
  const handleSelectScenario = (key: string | null) => {
    setActiveScenarioKey(key);
    activeScenarioKeyRef.current = key;
    if (key && TEST_SCENARIOS[key]) {
      const sc = TEST_SCENARIOS[key];
      setVoltage(sc.voltage_v);
      setTotalCurrent(sc.total_current_a);
      setTotalPower(sc.total_power_w);
      setAppliances(sc.appliances);
      setImu(sc.imu);
      setHarmonics({ source: "reference" });
      setMlInference(sc.ml_inference);
      setMaintenance(sc.predictive_maintenance);
      setBreakerStatus(sc.breaker_status);
      setStatusMode(`Scenario: ${sc.name}`);

      // Push telemetry point to DSO buffer
      const timeStr = new Date().toLocaleTimeString();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const newPoint: Record<string, any> = {
        time: timeStr,
        total: sc.total_current_a,
      };
      Object.entries(sc.appliances).forEach(([appName, detail]) => {
        newPoint[appName] = detail.current_rms_a ?? 0.0;
      });
      setChartData((prev) => [...prev, newPoint].slice(-bufferSeconds));

      if (sc.breaker_status === "TRIPPED") {
        playAlertTone(440, 300);
      } else if (sc.predictive_maintenance.bearing_fault) {
        playAlertTone(660, 250);
      }
    } else {
      setStatusMode("Live 1Hz Telemetry");
    }
  };

  // Two-Way Remote IoT Breaker Control with Confirmation Modal
  const openBreakerModal = (action?: "TRIP" | "RESET") => {
    const act = action || (breakerStatus === "TRIPPED" ? "RESET" : "TRIP");
    setTripAction(act);
    setShowTripModal(true);
  };

  const handleConfirmTrip = async () => {
    if (authToken.trim().length < 4) {
      alert("Please enter the security authentication token (at least 4 characters).");
      return;
    }
    try {
      setIsControlling(true);
      const res = await fetch(CONTROL_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          command: tripAction,
          auth_token: authToken,
          operator: operatorName,
          source: activeSource,
          command_id: `cmd_${Date.now()}`
        }),
      });
      if (res.ok) {
        const result = await res.json();
        setBreakerStatus(result.breaker_status || (tripAction === "TRIP" ? "TRIPPED" : "ARMED"));
        playAlertTone(tripAction === "TRIP" ? 440 : 980, 200);
        setShowTripModal(false);
      } else {
        const err = await res.json();
        const detailMsg = typeof err.detail === "string" ? err.detail : "Authentication Failed";
        alert(`Command Rejected: ${detailMsg}`);
      }
    } catch (err) {
      console.error("Failed to send remote control command:", err);
    } finally {
      setIsControlling(false);
    }
  };

  const toggleLineVisibility = (key: string) => {
    setHiddenLines((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClearChart = () => {
    chartBuffersRef.current[activeSource] = [];
    setChartData([]);
  };

  const handlePrintShiftReport = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const dataToExport = events.length > 0 ? events : [
      {
        id: 1,
        timestamp: new Date().toISOString(),
        appliance: mlInference.predicted_appliance || "Standby",
        current_a: totalCurrent,
        delta_i_a: 0.0,
        power_w: totalPower,
        vibration_g: imu.vibration_magnitude_g || 1.0,
        latency_us: benchmark.inference_latency_us || 14,
        status: totalCurrent >= 0.20 ? "ACTIVE" : "STANDBY",
        health_status: maintenance.anomaly_status || "Optimal"
      }
    ];

    const headers = [
      "Event ID",
      "Timestamp (UTC)",
      "Appliance Detected",
      "Current (A)",
      "Delta-I (A)",
      "Active Power (W)",
      "Vibration (g)",
      "Edge Latency (us)",
      "State",
      "Diagnostic Health Status"
    ];

    const rows = dataToExport.map((ev) => [
      ev.id,
      ev.timestamp,
      `"${ev.appliance}"`,
      ev.current_a,
      ev.delta_i_a,
      ev.power_w,
      ev.vibration_g,
      ev.latency_us,
      ev.status,
      `"${ev.health_status}"`
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `NILM_Audit_${activeSource.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeAppliancesList = useMemo(() => {
    return Object.entries(appliances)
      .filter(([, detail]) => detail.state === "ON")
      .map(([name]) => name);
  }, [appliances]);

  const activeCount = activeAppliancesList.length;

  const applianceKeys = useMemo(() => {
    return Object.keys(appliances);
  }, [appliances]);

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 antialiased selection:bg-cyan-500 selection:text-black relative overflow-x-hidden pb-12 sm:pb-16" style={{ backgroundImage: "radial-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px)", backgroundSize: "28px 28px" }}>
      {/* SCADA Industrial Motion Styles & Tabular Figures */}
      <style>{`
        @keyframes scadaFlow {
          from { stroke-dashoffset: 24; }
          to { stroke-dashoffset: 0; }
        }
        .scada-flow-active {
          animation: scadaFlow 0.9s linear infinite;
        }
        .scada-flow-fast {
          animation: scadaFlow 0.45s linear infinite;
        }
      `}</style>

      {/* Google Stitch Dynamic Ambient Lighting Aura */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-all duration-1000">
        <div
          className={`absolute -top-40 left-1/2 -translate-x-1/2 h-[550px] w-[900px] rounded-full blur-[140px] opacity-20 sm:opacity-25 transition-all duration-1000 ${
            breakerStatus === "TRIPPED"
              ? "bg-rose-600"
              : appliances["Electric Iron"]?.state === "ON"
              ? "bg-amber-500"
              : appliances["Ceiling Fan"]?.state === "ON"
              ? "bg-sky-500"
              : totalCurrent >= 0.20
              ? "bg-blue-600"
              : "bg-indigo-950/40"
          }`}
        />
      </div>

      {/* Top SCADA Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md print:hidden">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-6 sm:py-3 lg:px-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            {/* Top Row / Branding & Title */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-400 ring-1 ring-cyan-500/40 shrink-0 shadow-[0_0_15px_rgba(6,182,212,0.25)]">
                  <Zap className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <h1 className="text-sm font-bold tracking-tight text-white sm:text-base flex items-center gap-2">
                    <span className="font-extrabold tracking-tight bg-gradient-to-r from-white via-cyan-200 to-blue-400 bg-clip-text text-transparent sm:text-lg">
                      Gridvibe AI
                    </span>
                    <span className="hidden sm:inline text-xs text-slate-400 font-medium border-l border-slate-800 pl-2">
                      Non-Intrusive Load Monitoring (NILM) Telemetry Dashboard
                    </span>
                  </h1>
                  {/* Desktop Inline Badges */}
                  <div className="hidden sm:flex flex-wrap items-center gap-2 mt-1">
                    <span className="flex items-center gap-1.5 rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-400 ring-1 ring-blue-500/20">
                      <span
                        className={`inline-block h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                          packetFlash
                            ? "bg-emerald-400 scale-150 shadow-[0_0_8px_#34d399]"
                            : "bg-blue-400/60"
                        }`}
                      />
                      Live 1Hz Telemetry
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ${
                        todTariff.slot === "PEAK"
                          ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                          : todTariff.slot === "OFF-PEAK"
                          ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
                          : "bg-slate-800 text-slate-300 ring-slate-700"
                      }`}
                      title="Dynamic industrial tariff slab currently in effect"
                    >
                      ⚡ {todTariff.slot} TARIFF: ₹{(todTariff.rate_inr ?? 7.50).toFixed(2)}/kWh
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ${
                        breakerStatus === "TRIPPED"
                          ? "bg-rose-500/20 text-rose-300 ring-rose-500/40 animate-pulse"
                          : "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20"
                      }`}
                    >
                      {breakerStatus === "TRIPPED" ? "BREAKER TRIPPED (LOAD SHED)" : "MAINS ARMED"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Mobile Right Controls: Mute + View Mode Toggle */}
              <div className="flex md:hidden items-center gap-1.5">
                <button
                  onClick={() => setIsTestbenchOpen(true)}
                  className={`flex items-center justify-center rounded-lg border p-1.5 text-xs transition-colors ${
                    activeScenarioKey
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
                      : "border-cyan-500/30 bg-cyan-950/50 text-cyan-300"
                  }`}
                  title="Virtual Testbench"
                >
                  <Sliders className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setIsCopilotOpen(true)}
                  className="flex items-center justify-center rounded-lg border border-purple-500/40 bg-purple-950/50 p-1.5 text-xs text-purple-300"
                  title="AI Copilot"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setAlarmMuted(!alarmMuted)}
                  className={`flex items-center justify-center rounded-lg border p-1.5 text-xs transition-colors ${
                    alarmMuted
                      ? "border-slate-800 bg-slate-900 text-slate-500"
                      : "border-blue-500/30 bg-blue-500/10 text-blue-400"
                  }`}
                  title={alarmMuted ? "Audio muted" : "Audio active"}
                >
                  {alarmMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-0.5 text-xs">
                  <button
                    onClick={() => setViewMode("office")}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-all ${
                      viewMode === "office" ? "bg-blue-600 text-white" : "text-slate-400"
                    }`}
                  >
                    Office
                  </button>
                  <button
                    onClick={() => setViewMode("engineering")}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-all ${
                      viewMode === "engineering" ? "bg-blue-600 text-white" : "text-slate-400"
                    }`}
                  >
                    Eng
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Pill Sub-Bar (Visible only on mobile screens) */}
            <div className="flex sm:hidden items-center justify-between gap-1.5 overflow-x-auto text-[10px] pt-1 border-t border-slate-800/60">
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Mobile Wokwi <-> Hardware Switcher */}
                <div className="flex items-center rounded-md border border-slate-800 bg-slate-900 p-0.5 text-[10px]">
                  <button
                    onClick={() => handleSwitchSource("wokwi")}
                    className={`flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold transition-all ${
                      activeSource === "wokwi" ? "bg-cyan-600 text-white" : "text-slate-400"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${sourcesOverview.wokwi?.status === "ONLINE" ? "bg-emerald-400" : "bg-slate-600"}`} />
                    Wokwi
                  </button>
                  <button
                    onClick={() => handleSwitchSource("hardware")}
                    className={`flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold transition-all ${
                      activeSource === "hardware" ? "bg-emerald-600 text-white" : "text-slate-400"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${sourcesOverview.hardware?.status === "ONLINE" ? "bg-emerald-300 animate-pulse" : "bg-slate-600"}`} />
                    Real HW
                  </button>
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 font-bold uppercase ring-1 ${
                    todTariff.slot === "PEAK"
                      ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                      : "bg-slate-800 text-slate-300 ring-slate-700"
                  }`}
                >
                  ₹{(todTariff.rate_inr ?? 7.5).toFixed(2)}/u
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-bold uppercase ring-1 ${
                    breakerStatus === "TRIPPED"
                      ? "bg-rose-500/20 text-rose-300 ring-rose-500/40"
                      : "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20"
                  }`}
                >
                  {breakerStatus === "TRIPPED" ? "TRIPPED" : "ARMED"}
                </span>
              </div>
              <div className="shrink-0 font-medium">
                <span className="text-emerald-400 flex items-center gap-1 text-[10px]">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  </span>
                  {connectionState === "live" ? "Live" : statusMode}
                </span>
              </div>
            </div>

            {/* Desktop Mode Switcher + Sound Mute + Connection Status Badge */}
            <div className="hidden md:flex items-center gap-2">
              {/* Dual Source Live Switcher: Wokwi Sim <-> Real Hardware */}
              <div
                className="flex items-center rounded-xl border border-slate-800 bg-slate-900/90 p-1 text-xs"
                title="Switch live telemetry & breaker control between Wokwi Simulation and Real ESP32 Hardware"
              >
                <button
                  onClick={() => handleSwitchSource("wokwi")}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-all ${
                    activeSource === "wokwi"
                      ? "bg-cyan-600 text-white shadow-sm font-semibold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      sourcesOverview.wokwi?.status === "ONLINE"
                        ? "bg-emerald-300 shadow-[0_0_6px_#6ee7b7] animate-pulse"
                        : "bg-slate-600"
                    }`}
                  />
                  <span>Wokwi Sim</span>
                </button>
                <button
                  onClick={() => handleSwitchSource("hardware")}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-all ${
                    activeSource === "hardware"
                      ? "bg-emerald-600 text-white shadow-sm font-semibold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      sourcesOverview.hardware?.status === "ONLINE"
                        ? "bg-emerald-300 shadow-[0_0_6px_#6ee7b7] animate-pulse"
                        : "bg-slate-600"
                    }`}
                  />
                  <span>Real Hardware</span>
                </button>
              </div>

              {/* Audio Alarm Mute Toggle */}
              <button
                onClick={() => setAlarmMuted(!alarmMuted)}
                className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-xs transition-colors ${
                  alarmMuted
                    ? "border-slate-800 bg-slate-900 text-slate-500 hover:text-slate-300"
                    : "border-blue-500/30 bg-blue-500/10 text-blue-400"
                }`}
                title={alarmMuted ? "Audio alarms muted" : "Audio alarms active (Web Audio API)"}
              >
                {alarmMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              {/* View Mode Toggle */}
              <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900/90 p-1 text-xs">
                <button
                  onClick={() => setViewMode("office")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${
                    viewMode === "office"
                      ? "bg-blue-600 text-white shadow-sm font-semibold"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title="Simplified view for office staff & facility managers"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Office View</span>
                </button>
                <button
                  onClick={() => setViewMode("engineering")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${
                    viewMode === "engineering"
                      ? "bg-blue-600 text-white shadow-sm font-semibold"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title="Deep diagnostic view with waveforms & TinyML benchmark"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Engineering View</span>
                </button>
              </div>

              {/* Virtual Hardware Testbench Button */}
              <button
                onClick={() => setIsTestbenchOpen(true)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all shadow-sm ${
                  activeScenarioKey
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.3)] animate-pulse"
                    : "border-cyan-500/30 bg-cyan-950/40 text-cyan-300 hover:bg-cyan-900/60 hover:border-cyan-400"
                }`}
                title="Open Interactive Hardware Testbench & Scenario Injector"
              >
                <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                <span>Testbench</span>
                {activeScenarioKey && (
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
                )}
              </button>

              {/* Gridvibe Copilot AI Assistant Button */}
              <button
                onClick={() => setIsCopilotOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-950/40 px-3 py-1.5 text-xs font-bold text-purple-200 hover:bg-purple-900/60 hover:border-purple-400 transition-all shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                title="Open Gridvibe Copilot (AI SCADA Assistant)"
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-400 animate-pulse" />
                <span>AI Copilot</span>
              </button>

              {/* Connection Status Badge (6-State FSM) */}
              <div
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition-all ${
                  connectionState === "live"
                    ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30"
                    : connectionState === "waking_server"
                    ? "bg-amber-500/15 text-amber-300 ring-amber-500/40 animate-pulse"
                    : connectionState === "stale"
                    ? "bg-amber-500/10 text-amber-400 ring-amber-500/30"
                    : connectionState === "offline"
                    ? "bg-slate-800 text-slate-400 ring-slate-700"
                    : connectionState === "error"
                    ? "bg-rose-500/15 text-rose-400 ring-rose-500/40"
                    : "bg-blue-500/10 text-blue-400 ring-blue-500/30"
                }`}
              >
                {connectionState === "live" ? (
                  <>
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                    </span>
                    <Wifi className="h-3.5 w-3.5" />
                    <span>{statusMode}</span>
                  </>
                ) : connectionState === "waking_server" ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-400" />
                    <span>Waking ({wakingElapsed}s)</span>
                  </>
                ) : connectionState === "stale" ? (
                  <>
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <span>Stale Telemetry</span>
                  </>
                ) : connectionState === "offline" ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5" />
                    <span>{statusMode}</span>
                  </>
                ) : connectionState === "error" ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                    <span>Cloud Offline</span>
                  </>
                ) : (
                  <>
                    <Server className="h-3.5 w-3.5 animate-pulse text-blue-400" />
                    <span>Connecting...</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Render Free-Tier Cold Start Banner with Countdown & Progress */}
        {connectionState === "waking_server" && (
          <div className="flex flex-col gap-2.5 rounded-xl border border-blue-500/30 bg-blue-950/40 p-4 text-xs text-blue-200 print:hidden shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-bold">
                <RefreshCw className="h-4 w-4 animate-spin text-blue-400" />
                <span>Cloud Server Waking Up (Render Cold Start)</span>
              </div>
              <span className="font-mono text-xs text-blue-300">Elapsed: {wakingElapsed}s / ~50s</span>
            </div>
            <p className="text-slate-300 text-[11px]">
              Render automatically spins down idle free-tier web services. The backend is restoring SQLite state and launching the MQTT subscriber thread. Live telemetry stream will resume automatically.
            </p>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-blue-500 h-1.5 rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${Math.min(100, Math.max(10, (wakingElapsed / 45) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Offline / Tunnel Waiting Banner */}
        {connectionState === "error" && (
          <div className="flex flex-col gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3.5 text-xs text-rose-300 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div className="flex items-center gap-2.5">
              <Radio className="h-4 w-4 shrink-0 animate-pulse text-rose-400" />
              <span>
                <strong>Backend Connection Error:</strong> Unable to reach{" "}
                <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-rose-200">
                  {API_URL}
                </code>
                . Retrying connection...
              </span>
            </div>
            <span className="font-mono text-[11px] text-rose-400/80">Retrying...</span>
          </div>
        )}

        {/* Remote Circuit Breaker Alert Banner (when tripped) */}
        {breakerStatus === "TRIPPED" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-rose-600/40 bg-rose-950/40 p-4 text-xs text-rose-300 print:hidden">
            <div className="flex items-center gap-3">
              <AlertOctagon className="h-6 w-6 text-rose-400 shrink-0 animate-bounce" />
              <div>
                <h4 className="font-bold text-white text-sm">Emergency Load Shedding Active — Mains Disconnected</h4>
                <p className="text-slate-300">
                  A remote trip command was issued to the ESP32 edge node. Power has been disconnected to protect circuits.
                </p>
              </div>
            </div>
            <button
              onClick={() => openBreakerModal("RESET")}
              disabled={isControlling}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white shadow-md hover:bg-emerald-500 disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${isControlling ? "animate-spin" : ""}`} />
              <span>Reset Breaker & Restore Power</span>
            </button>
          </div>
        )}

        {viewMode === "office" ? (
          /* ================================================================= */
          /* SIMPLE OFFICE VIEW: Clean, Restrained Industrial Aesthetic       */
          /* ================================================================= */
          <div className="space-y-6">
                        {/* 1. AEROSPACE MISSION CONTROL CYBER-PHYSICAL TELEMETRY CLUSTER */}
            <section className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-b from-slate-900/95 via-slate-950/98 to-slate-950 p-5 sm:p-7 shadow-2xl backdrop-blur-2xl ring-1 ring-white/10">
              {/* Top Neon Laser Highlight */}
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />

              <div className="flex flex-col lg:flex-row items-stretch justify-between gap-6">
                {/* Left Flight Column: Context & Master Status */}
                <div className="flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    {/* Status Pill & Live Timestamp */}
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                          breakerStatus === "TRIPPED"
                            ? "bg-rose-500/20 text-rose-300 ring-2 ring-rose-500/40 animate-pulse"
                            : totalCurrent < 0.20
                            ? "bg-slate-800 text-slate-400 ring-1 ring-slate-700"
                            : appliances["Electric Iron"]?.state === "ON"
                            ? "bg-amber-500/20 text-amber-300 ring-2 ring-amber-500/40"
                            : "bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-500/40"
                        }`}
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            breakerStatus === "TRIPPED"
                              ? "bg-rose-400 animate-ping"
                              : totalCurrent < 0.20
                              ? "bg-slate-400"
                              : appliances["Electric Iron"]?.state === "ON"
                              ? "animate-ping bg-amber-400"
                              : "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                          }`}
                        />
                        {breakerStatus === "TRIPPED"
                          ? "EMERGENCY LOAD SHED ACTIVE"
                          : totalCurrent < 0.20
                          ? "GRID QUIESCENT / STANDBY"
                          : activeCount > 1
                          ? `CONCURRENT LOADS (${activeCount} ACTIVE)`
                          : appliances["Electric Iron"]?.state === "ON"
                          ? "HIGH THERMAL POWER LOAD"
                          : "NOMINAL POWER DISAGGREGATION"}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        TELEMETRY SYNC: {lastUpdated || "--:--:--"}
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
                      {breakerStatus === "TRIPPED"
                        ? "Mains Circuit Cut Off via Remote Contactor"
                        : totalCurrent < 0.20
                        ? "Office Grid Quiescent — All Monitored Devices Idle"
                        : activeCount > 1
                        ? `Concurrent Disaggregation: ${activeAppliancesList.join(" + ")}`
                        : appliances["Electric Iron"]?.state === "ON"
                        ? "Electric Iron Active — Heavy Resistive Heating Load"
                        : appliances["Ceiling Fan"]?.state === "ON"
                        ? "Ceiling Fan Operating — Inductive Motor Waveform"
                        : "Fast Charger Active — Solid-State SMPS Electronic Load"}
                    </h2>

                    <p className="mt-2 text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
                      {breakerStatus === "TRIPPED"
                        ? "The onboard contactor was remotely opened via full-duplex MQTT control. Air-gap isolation verified. Zero current downstream."
                        : totalCurrent < 0.20
                        ? "Edge TinyML inference is in quiescent baseline mode (ΔI <= 0.1125A). Sub-threshold current draw (< 0.18 A)."
                        : appliances["Electric Iron"]?.state === "ON"
                        ? `High current draw detected (${totalPower.toFixed(0)}W). Estimated burn rate: ₹${((totalPower / 1000) * (todTariff.rate_inr ?? 7.5)).toFixed(2)}/hr at the active ${todTariff.slot} tariff slab.`
                        : `Real-time disaggregated power: ${totalPower.toFixed(0)} Watts at ₹${((totalPower / 1000) * (todTariff.rate_inr ?? 7.5)).toFixed(2)} per operating hour.`}
                    </p>
                  </div>

                  {/* Run Rate & Active Channel Badges */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 flex items-center gap-2.5 shadow-inner">
                      <div className="text-[10px] uppercase font-bold text-slate-500 font-mono">Current Run Rate:</div>
                      <div className="font-mono tabular-nums text-sm font-bold text-white">
                        ₹{((totalPower / 1000.0) * (todTariff.rate_inr ?? 7.5)).toFixed(2)}
                        <span className="text-[10px] text-slate-400 font-normal"> / hour</span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 flex items-center gap-2.5 shadow-inner">
                      <div className="text-[10px] uppercase font-bold text-slate-500 font-mono">Disaggregated Channels:</div>
                      <div className="font-mono text-sm font-bold text-cyan-400">
                        {activeCount} of {applianceKeys.length} Online
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Flight Column: Aerospace 3-Gauge Instrument Cluster + Skeuomorphic Contactor */}
                <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-3 shrink-0">
                  {/* The 3 Radial Gauges */}
                  <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                    <RadialGauge
                      value={voltage}
                      min={0}
                      max={300}
                      unit="VOLTS"
                      label="AC Grid"
                      nominal="50 Hz"
                      color="#22d3ee"
                      glowColor="rgba(34, 211, 238, 0.4)"
                      size={105}
                    />
                    <RadialGauge
                      value={totalCurrent}
                      min={0}
                      max={10}
                      unit="AMPS"
                      label="Line Current"
                      nominal="SCT-013"
                      color={breakerStatus === "TRIPPED" ? "#f43f5e" : totalCurrent > 2.5 ? "#f59e0b" : "#38bdf8"}
                      glowColor={breakerStatus === "TRIPPED" ? "rgba(244, 63, 94, 0.4)" : totalCurrent > 2.5 ? "rgba(245, 158, 11, 0.4)" : "rgba(56, 189, 248, 0.4)"}
                      size={105}
                    />
                    <RadialGauge
                      value={totalPower}
                      min={0}
                      max={3000}
                      unit="WATTS"
                      label="Active Power"
                      nominal="Real P"
                      color={breakerStatus === "TRIPPED" ? "#f43f5e" : totalPower > 1500 ? "#f59e0b" : "#34d399"}
                      glowColor={breakerStatus === "TRIPPED" ? "rgba(244, 63, 94, 0.4)" : totalPower > 1500 ? "rgba(245, 158, 11, 0.4)" : "rgba(52, 211, 153, 0.4)"}
                      size={105}
                    />
                  </div>

                  {/* Skeuomorphic Contactor Switch */}
                  <div className="w-full sm:w-64 lg:w-full xl:w-64">
                    <MasterContactorSwitch
                      status={breakerStatus}
                      isControlling={isControlling}
                      onToggle={() => openBreakerModal()}
                    />
                  </div>
                </div>
              </div>
            </section>

{/* 2. Four Clean Office KPI Cards */}
            <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {/* Office Electricity Bill Card */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Office Electricity Bill
                  </span>
                  <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
                    <Coins className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    ₹{(analytics.cost_inr ?? 0).toFixed(2)}
                  </span>
                  <span className="text-xs font-medium text-slate-400">Session Total</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {todTariff.slot} Slab: ₹{(todTariff.rate_inr ?? 7.50).toFixed(2)}/kWh
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                  <span className="text-slate-400">Est. Monthly Bill:</span>
                  <span className="font-mono font-bold text-slate-200">
                    ₹{(analytics.projected_monthly_inr ?? 0).toFixed(0)} / mo
                  </span>
                </div>
              </div>

              {/* Time-of-Day Tariff & Savings Optimizer Card */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    ToD Tariff Optimizer
                  </span>
                  <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
                    <Clock className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl font-extrabold tracking-tight text-white">
                    {todTariff.slot}
                  </span>
                  <span className="text-xs font-semibold text-blue-400">
                    ₹{(todTariff.rate_inr ?? 7.50).toFixed(2)} / kWh
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400 truncate">
                  {todTariff.slot === "PEAK"
                    ? "Peak hours (6 PM - 10 PM) in effect."
                    : todTariff.slot === "OFF-PEAK"
                    ? "Off-peak hours active (Max discount)."
                    : "Standard daytime commercial tariff."}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                  <span className="text-slate-400">Off-Peak Potential:</span>
                  <span className="font-bold text-emerald-400">Save up to 50%</span>
                </div>
              </div>

              {/* Equipment Health & Safety Alert */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Equipment Safety & Health
                  </span>
                  <div
                    className={`rounded-xl p-2.5 ${
                      maintenance.bearing_fault
                        ? "bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/30"
                        : "bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30"
                    }`}
                  >
                    {maintenance.bearing_fault ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <ShieldCheck className="h-5 w-5" />
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {maintenance.health_score ?? 100}%
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      maintenance.bearing_fault ? "text-amber-400" : "text-emerald-400"
                    }`}
                  >
                    {maintenance.bearing_fault ? "Inspection Needed" : "Optimal Condition"}
                  </span>
                </div>

                {/* 10-Segment LED Health Status Bar */}
                <div className="mt-2.5 flex items-center gap-1" title={`Vibration Health Index: ${maintenance.health_score ?? 100}%`}>
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const score = maintenance.health_score ?? 100;
                    const isLit = score >= (idx + 1) * 10 - 5;
                    const isAlertZone = idx < 6;
                    const isWarningZone = idx >= 6 && idx < 8;
                    return (
                      <div
                        key={`office-health-seg-${idx}`}
                        className={`h-1.5 flex-1 rounded-sm transition-all duration-300 ${
                          !isLit
                            ? "bg-slate-800"
                            : isAlertZone
                            ? "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.7)]"
                            : isWarningZone
                            ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]"
                            : "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]"
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="mt-1 text-xs text-slate-500 truncate">
                  {maintenance.bearing_fault
                    ? "Abnormal vibration detected on fan motor."
                    : "Kinetic vibration within nominal baseline threshold (|a| <= 1.10 g)."}
                </p>
                <div className="mt-4 flex items-center gap-1.5 border-t border-slate-800 pt-3 text-xs">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      maintenance.bearing_fault ? "animate-ping bg-amber-400" : "bg-emerald-400"
                    }`}
                  />
                  <span className={maintenance.bearing_fault ? "text-amber-300 font-semibold" : "text-emerald-300"}>
                    {maintenance.bearing_fault
                      ? "Check Ceiling Fan for loose mounting"
                      : "All monitored devices operating within safety limits"}
                  </span>
                </div>
              </div>

              {/* Eco & Carbon Impact */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Office Carbon Footprint
                  </span>
                  <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
                    <Leaf className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {(analytics.carbon_g ?? 0).toFixed(1)}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">g CO₂</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Calculated from total consumed energy</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                  <span className="text-slate-400">Efficiency Rating:</span>
                  <span className="font-bold text-slate-200">Grade A (Eco-Friendly)</span>
                </div>
              </div>
            </section>

            {/* 3. Restrained Office Appliance Cards with Duty Cycles & Running Hours */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold tracking-tight text-white sm:text-lg">
                    Office Appliances
                  </h3>
                  <p className="text-xs text-slate-400">
                    Real-time status, running hours, and duty cycle of connected equipment
                  </p>
                </div>
                <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300">
                  {activeCount} of {applianceKeys.length} Running
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {Object.entries(appliances).map(([name, detail]) => {
                  const meta = getApplianceMeta(name);
                  const IconComponent = meta.icon;
                  const isActive = detail.state === "ON";
                  const duty = dutyCycles[name] || { runtime_str: "0m 0s", duty_cycle_pct: 0 };

                  return (
                    <div
                      key={`office-${name}`}
                      className={`relative overflow-hidden rounded-xl border p-5 shadow-sm backdrop-blur-md transition-all duration-300 ${
                        isActive
                          ? `${meta.activeBorder} ${meta.activeShadow} ${meta.activeRing} bg-slate-900/90`
                          : "border-slate-800 bg-slate-900/40 opacity-75"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-300 ${
                              isActive ? meta.activeIconBg : "bg-slate-800/60 text-slate-500 ring-1 ring-slate-700/50"
                            }`}
                          >
                            <IconComponent
                              className={`h-5 w-5 ${
                                isActive && meta.spinOnActive ? "animate-spin" : ""
                              } ${isActive && meta.pulseOnActive ? "animate-pulse" : ""}`}
                              style={{ animationDuration: meta.spinOnActive ? "3s" : "1.5s" }}
                            />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-sm sm:text-base">{name}</h4>
                            <p className="text-xs text-slate-400">{meta.type}</p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isActive
                              ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                              : "bg-slate-800 text-slate-400 ring-1 ring-slate-700"
                          }`}
                        >
                          {isActive ? "IN USE" : "STANDBY"}
                        </span>
                      </div>

                      {/* Cumulative Duty Cycle & Running Hours Meter */}
                      <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-950/60 p-2.5 text-xs border border-slate-800/80">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Clock className="h-3.5 w-3.5 text-blue-400" />
                          <span>Active Time:</span>
                          <span className="font-mono font-semibold text-slate-200">{duty.runtime_str || "0m"}</span>
                        </div>
                        <div className="text-slate-400">
                          <span>Duty: </span>
                          <span className="font-mono font-bold text-blue-400">{duty.duty_cycle_pct ?? 0}%</span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-baseline justify-between border-t border-slate-800 pt-3">
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-slate-500">Power Draw</span>
                          <div className="font-mono text-lg font-bold text-white">
                            {isActive ? `${(detail.power_w ?? 0).toFixed(0)} W` : "0 W"}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] uppercase tracking-wider text-slate-500">Run Cost</span>
                          <div className="font-mono text-xs font-bold text-slate-300">
                            {isActive ? `~₹${(((detail.power_w ?? 0) / 1000) * (todTariff.rate_inr ?? 7.5)).toFixed(2)}/hr` : "₹0.00"}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. Switch to Engineering View Callout Banner */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5 print:hidden">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400 ring-1 ring-blue-500/20">
                  <Cpu className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Facility Engineer or Lab Evaluator?</h4>
                  <p className="text-xs text-slate-400">
                    Switch to Engineering View for live waveforms, 3-axis accelerometer vectors, microsecond latency benchmarks, and CSV audit downloads.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewMode("engineering")}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm ring-1 ring-blue-500/40 transition-all hover:bg-blue-500 active:scale-95 shrink-0"
              >
                <span>Switch to Engineering View</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          /* ================================================================= */
          /* ADVANCED ENGINEERING VIEW: Restrained Industrial Precision SCADA */
          /* ================================================================= */
          <div className="space-y-6">
            {/* Engineering Subsystem Tab Navigation Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-950 p-1 border border-slate-800 text-xs">
                <button
                  onClick={() => setEngTab("sld")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold transition-all ${
                    engTab === "sld"
                      ? "bg-cyan-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-400"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <GitBranch className="h-4 w-4" />
                  <span>Power Flow & Grid (SLD)</span>
                </button>
                <button
                  onClick={() => setEngTab("dso")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold transition-all ${
                    engTab === "dso"
                      ? "bg-cyan-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-400"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Waves className="h-4 w-4" />
                  <span>Waveforms & Harmonics (DSO)</span>
                </button>
                <button
                  onClick={() => setEngTab("ml")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold transition-all ${
                    engTab === "ml"
                      ? "bg-cyan-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-400"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Cpu className="h-4 w-4" />
                  <span>TinyML & Diagnostics (XAI)</span>
                </button>
                <button
                  onClick={() => setEngTab("audit")}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold transition-all ${
                    engTab === "audit"
                      ? "bg-cyan-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-400"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Audit & Compliance</span>
                </button>
              </div>

              {/* Quick Telemetry Vector Badges */}
              <div className="hidden lg:flex items-center gap-3 text-xs font-mono text-slate-400 bg-slate-900/80 px-3.5 py-1.5 rounded-xl border border-slate-800">
                <div>V: <span className="text-white font-bold">{voltage.toFixed(1)}V</span></div>
                <div>I: <span className="text-cyan-400 font-bold">{totalCurrent.toFixed(2)}A</span></div>
                <div>P: <span className="text-emerald-400 font-bold">{totalPower.toFixed(1)}W</span></div>
                <div>Contactor: <span className={breakerStatus === "TRIPPED" ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>{breakerStatus}</span></div>
              </div>
            </div>

            {/* Subsystem 1: Power Flow Topology & Single-Line Diagram */}
            {engTab === "sld" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Live Metric Primary KPI Cluster (Aerospace Instruments) */}
            <section className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-b from-slate-900/95 via-slate-950/98 to-slate-950 p-5 sm:p-7 shadow-2xl backdrop-blur-2xl ring-1 ring-white/10">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />

              <div className="flex flex-col lg:flex-row items-stretch justify-between gap-6">
                {/* Diagnostic Vectors Header */}
                <div className="flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-mono font-bold uppercase text-cyan-300 ring-1 ring-cyan-500/40">
                        DIAGNOSTIC TELEMETRY SUITE
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        Xtensa Dual-Core 240MHz (ESP32)
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                      Raw Electrical Waveforms & Multi-Sensor Kinetic Vector Stream
                    </h2>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      5 kHz burst AC RMS + Goertzel harmonic DFT on ADC1_CH6 (GPIO 34). I2C IMU rotational angular velocity (MPU-6050) fused at the edge to eliminate ceiling fan vs solid-state charger ambiguity.
                    </p>
                  </div>

                  {/* Benchmark & Apparent Power Badges */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 flex items-center gap-2 shadow-inner">
                      <span className="text-[10px] font-mono uppercase text-slate-500 font-bold">Apparent Power:</span>
                      <span className="font-mono tabular-nums text-sm font-bold text-white">{(voltage * totalCurrent).toFixed(0)} VA</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 flex items-center gap-2 shadow-inner">
                      <span className="text-[10px] font-mono uppercase text-slate-500 font-bold">Power Factor (cos φ):</span>
                      <span className="font-mono tabular-nums text-sm font-bold text-cyan-400">
                        {(voltage * totalCurrent) > 0 ? Math.min(1.0, totalPower / (voltage * totalCurrent)).toFixed(2) : "1.00"}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 flex items-center gap-2 shadow-inner">
                      <span className="text-[10px] font-mono uppercase text-slate-500 font-bold">TinyML Latency:</span>
                      <span className="font-mono tabular-nums text-sm font-bold text-emerald-400">
                        {benchmark.inference_latency_us ?? 14} µs (0.014 ms)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Flight Column: Aerospace 3-Gauge Instrument Cluster + Skeuomorphic Contactor */}
                <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-3 shrink-0">
                  <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                    <RadialGauge
                      value={voltage}
                      min={0}
                      max={300}
                      unit="VOLTS"
                      label="Mains V"
                      nominal="50 Hz"
                      color="#22d3ee"
                      glowColor="rgba(34, 211, 238, 0.4)"
                      size={105}
                    />
                    <RadialGauge
                      value={totalCurrent}
                      min={0}
                      max={10}
                      unit="AMPS"
                      label="Line I"
                      nominal="ADC1 GPIO 34"
                      color={breakerStatus === "TRIPPED" ? "#f43f5e" : totalCurrent > 2.5 ? "#f59e0b" : "#38bdf8"}
                      glowColor={breakerStatus === "TRIPPED" ? "rgba(244, 63, 94, 0.4)" : totalCurrent > 2.5 ? "rgba(245, 158, 11, 0.4)" : "rgba(56, 189, 248, 0.4)"}
                      size={105}
                    />
                    <RadialGauge
                      value={totalPower}
                      min={0}
                      max={3000}
                      unit="WATTS"
                      label="Active P"
                      nominal="Real Power"
                      color={breakerStatus === "TRIPPED" ? "#f43f5e" : totalPower > 1500 ? "#f59e0b" : "#34d399"}
                      glowColor={breakerStatus === "TRIPPED" ? "rgba(244, 63, 94, 0.4)" : totalPower > 1500 ? "rgba(245, 158, 11, 0.4)" : "rgba(52, 211, 153, 0.4)"}
                      size={105}
                    />
                  </div>

                  <div className="w-full sm:w-64 lg:w-full xl:w-64">
                    <MasterContactorSwitch
                      status={breakerStatus}
                      isControlling={isControlling}
                      onToggle={() => openBreakerModal()}
                    />
                  </div>
                </div>
              </div>
            </section>
                {/* Real-Time Power Flow Topology (Single-Line Diagram) */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 shadow-sm backdrop-blur-md">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20">
                    <Network className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
                      <span>Real-Time Power Distribution Topology (Single-Line Diagram)</span>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono text-emerald-400 ring-1 ring-emerald-500/30">
                        Live Flow
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Physical circuit flow: 230V Utility Grid ➔ SCT-013 CT Clamp ➔ Contactor Relay (GPIO 2) ➔ Branch Loads
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
                  <span className="text-slate-500">Mains Load:</span>
                  <span className="font-bold text-white font-mono">{totalPower.toFixed(0)} W ({totalCurrent.toFixed(2)} A)</span>
                </div>
              </div>

              {/* Topology Canvas */}
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-4 overflow-x-auto">
                <div className="min-w-[620px] flex items-center justify-between gap-3">
                  {/* Node 1: Grid Mains */}
                  <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-slate-800 bg-slate-900/80 w-32 shrink-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Source</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
                      <Zap className="h-5 w-5" />
                    </div>
                    <span className="font-bold text-xs text-white">230V Grid</span>
                    <span className="text-[10px] font-mono text-slate-400">50 Hz AC</span>
                  </div>

                  {/* Flow Arrow 1: Utility Grid -> CT Clamp */}
                  <div className="flex-1 flex flex-col items-center px-1">
                    <span className="text-[9px] font-mono tabular-nums text-blue-400/90 mb-1 font-semibold">{totalCurrent.toFixed(2)}A RMS</span>
                    <svg className="w-full h-3 overflow-visible" viewBox="0 0 100 12" preserveAspectRatio="none">
                      <line x1="0" y1="6" x2="100" y2="6" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                      {totalCurrent > 0.05 && breakerStatus !== "TRIPPED" && (
                        <line
                          x1="0"
                          y1="6"
                          x2="100"
                          y2="6"
                          stroke="#60a5fa"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray="6 6"
                          className={totalCurrent >= 2.0 ? "scada-flow-fast" : "scada-flow-active"}
                        />
                      )}
                    </svg>
                  </div>

                  {/* Node 2: SCT-013 Sensor Node */}
                  <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-slate-800 bg-slate-900/80 w-36 shrink-0 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Edge Sensing</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
                      <Gauge className="h-5 w-5" />
                    </div>
                    <span className="font-bold text-xs text-white">SCT-013 CT</span>
                    <span className="text-[10px] font-mono text-cyan-300">ADC1 GPIO 34</span>
                  </div>

                  {/* Flow Arrow 2: CT Clamp -> Contactor Relay */}
                  <div className="flex-1 flex flex-col items-center px-1">
                    <span className="text-[9px] font-mono tabular-nums text-cyan-400/90 mb-1 font-semibold">1 kHz Sampling</span>
                    <svg className="w-full h-3 overflow-visible" viewBox="0 0 100 12" preserveAspectRatio="none">
                      <line x1="0" y1="6" x2="100" y2="6" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                      {totalCurrent > 0.05 && breakerStatus !== "TRIPPED" && (
                        <line
                          x1="0"
                          y1="6"
                          x2="100"
                          y2="6"
                          stroke="#22d3ee"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray="6 6"
                          className={totalCurrent >= 2.0 ? "scada-flow-fast" : "scada-flow-active"}
                        />
                      )}
                    </svg>
                  </div>

                  {/* Node 3: Contactor / Mains Relay */}
                  <div
                    onClick={() => openBreakerModal()}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02] w-36 shrink-0 shadow-sm ${
                      breakerStatus === "TRIPPED"
                        ? "border-rose-500/80 bg-rose-950/40 text-rose-300 ring-2 ring-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.25)]"
                        : "border-emerald-500/50 bg-emerald-950/20 text-emerald-300 ring-1 ring-emerald-500/30 hover:border-emerald-400"
                    }`}
                    title="Click to toggle remote breaker contactor"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      {breakerStatus === "TRIPPED" ? "AIR GAP: OPEN" : "CONTACTOR: CLOSED"}
                    </span>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                        breakerStatus === "TRIPPED"
                          ? "bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40"
                          : "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30"
                      }`}
                    >
                      <Power className="h-5 w-5" />
                    </div>
                    <span className="font-bold text-xs">Relay (GPIO 2)</span>
                    <div className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/50 border border-slate-800">
                      {breakerStatus === "TRIPPED" ? (
                        <span className="text-rose-400 font-bold tracking-widest">─● / ●─</span>
                      ) : (
                        <span className="text-emerald-400 font-bold tracking-widest">─●══●─</span>
                      )}
                    </div>
                  </div>

                  {/* Flow Arrow 3: Contactor -> Branch Bus */}
                  <div className="flex-1 flex flex-col items-center px-1">
                    <span className="text-[9px] font-mono tabular-nums text-slate-400 mb-1 font-semibold">{activeCount} Load Branch{activeCount !== 1 ? "es" : ""}</span>
                    <svg className="w-full h-3 overflow-visible" viewBox="0 0 100 12" preserveAspectRatio="none">
                      <line x1="0" y1="6" x2="100" y2="6" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                      {activeCount > 0 && breakerStatus !== "TRIPPED" && (
                        <line
                          x1="0"
                          y1="6"
                          x2="100"
                          y2="6"
                          stroke="#34d399"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray="6 6"
                          className={totalCurrent >= 2.0 ? "scada-flow-fast" : "scada-flow-active"}
                        />
                      )}
                    </svg>
                  </div>

                  {/* Node 4: Disaggregated Appliance Sub-bus */}
                  <div className="flex flex-col gap-2 shrink-0 w-52">
                    {Object.entries(appliances).map(([name, detail]) => {
                      const meta = getApplianceMeta(name);
                      const IconComp = meta.icon;
                      const isBranchActive = detail.state === "ON" && breakerStatus !== "TRIPPED";

                      return (
                        <div
                          key={`sld-${name}`}
                          className={`flex items-center justify-between p-2 rounded-lg border text-xs transition-all ${
                            isBranchActive
                              ? `${meta.activeBorder} ${meta.activeShadow} bg-slate-900`
                              : "border-slate-800/80 bg-slate-950/50 opacity-60"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <IconComp
                              className={`h-3.5 w-3.5 ${
                                isBranchActive && meta.spinOnActive ? "animate-spin text-sky-400" : ""
                              } ${isBranchActive && meta.pulseOnActive ? "animate-pulse text-amber-400" : ""}`}
                              style={{ animationDuration: "3s" }}
                            />
                            <span className="font-semibold text-[11px] text-white truncate max-w-[85px]">
                              {name}
                            </span>
                          </div>
                          <div className="text-right font-mono text-[10px]">
                            <span className={isBranchActive ? "text-emerald-300 font-bold" : "text-slate-500"}>
                              {isBranchActive ? `${(detail.power_w ?? 0).toFixed(0)}W` : "0W"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
                {/* Dynamic Disaggregated Appliance UI Cards with Duty Cycles */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                    Disaggregated Appliance Telemetry & Duty Cycles
                  </h2>
                  <p className="text-xs text-slate-400">
                    Simultaneous multi-load states, active power draws, and operational duty cycles
                  </p>
                </div>
                <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-xs font-mono text-slate-300">
                  {applianceKeys.length} Channels
                </span>
              </div>

              {applianceKeys.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-slate-500">
                  <Activity className="mx-auto mb-2 h-6 w-6 animate-pulse text-slate-600" />
                  <p className="text-sm">Waiting for appliance telemetry stream from backend...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(appliances).map(([name, detail]) => {
                    const meta = getApplianceMeta(name);
                    const IconComponent = meta.icon;
                    const isActive = detail.state === "ON";
                    const duty = dutyCycles[name] || { runtime_str: "0m 0s", duty_cycle_pct: 0 };

                    return (
                      <div
                        key={name}
                        className={`relative overflow-hidden rounded-xl border p-5 shadow-sm backdrop-blur-md transition-all duration-300 ${
                          isActive
                            ? `${meta.activeBorder} ${meta.activeShadow} ${meta.activeRing} bg-slate-900/90`
                            : "border-slate-800 bg-slate-900/40 opacity-75"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-300 ${
                                isActive ? meta.activeIconBg : "bg-slate-800/60 text-slate-500 ring-1 ring-slate-700/50"
                              }`}
                            >
                              <IconComponent
                                className={`h-5 w-5 ${
                                  isActive && meta.spinOnActive ? "animate-spin" : ""
                                } ${isActive && meta.pulseOnActive ? "animate-pulse" : ""}`}
                                style={{ animationDuration: meta.spinOnActive ? "3s" : "1.5s" }}
                              />
                            </div>
                            <div>
                              <h3 className="font-semibold text-white">{name}</h3>
                              <p className="text-[11px] text-slate-400">{meta.type}</p>
                            </div>
                          </div>

                          {/* State Badge */}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              detail.state === "ON"
                                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                                : detail.state === "IDLE"
                                ? "bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/30"
                                : "bg-slate-800 text-slate-400 ring-1 ring-slate-700"
                            }`}
                          >
                            {detail.state}
                          </span>
                        </div>

                        {/* Duty Cycle & Runtime Counter */}
                        <div className="mt-3.5 flex items-center justify-between rounded-lg bg-slate-950/70 p-2 text-xs border border-slate-800/80">
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <Clock className="h-3 w-3 text-blue-400" />
                            <span>Run:</span>
                            <span className="font-mono text-slate-200 font-semibold">{duty.runtime_str || "0m"}</span>
                          </div>
                          <div className="text-slate-400">
                            <span>Duty: </span>
                            <span className="font-mono font-bold text-blue-400">{duty.duty_cycle_pct ?? 0}%</span>
                          </div>
                        </div>

                        {/* Current & Power Readouts */}
                        <div className="mt-4 flex items-baseline justify-between border-t border-slate-800 pt-3">
                          <div>
                            <span className="text-[11px] uppercase tracking-wider text-slate-500">Current</span>
                            <div className="flex items-baseline gap-1">
                              <span className="font-mono tabular-nums text-2xl font-bold text-white">
                                {(detail.current_rms_a ?? 0).toFixed(2)}
                              </span>
                              <span className="text-xs font-medium text-slate-400">
                                A
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] uppercase tracking-wider text-slate-500">Power</span>
                            <div className="flex items-baseline justify-end gap-1">
                              <span className="font-mono tabular-nums text-2xl font-bold text-white">
                                {(detail.power_w ?? 0).toFixed(0)}
                              </span>
                              <span className="text-xs font-medium text-slate-400">
                                W
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
              </div>
            )}

            {/* Subsystem 2: Waveforms & Harmonic FFT Spectrum */}
            {engTab === "dso" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Live Recharts Line Graph Section */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-sm backdrop-blur-md sm:p-6 print:hidden">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px] font-extrabold uppercase ring-1 ring-cyan-500/40">
                          DSO CHANNEL A
                        </span>
                        <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
                          Digital Storage Oscilloscope & Power Quality (1 Hz Stream)
                        </h2>
                      </div>
                      <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-slate-500 mt-0.5">
                        <span className="text-cyan-400">CH1: 230V Nominal (Assumed)</span> | 
                        <span className="text-blue-400">CH2: SCT-013 CT (5 kHz RMS)</span> | 
                        <span>TIMEBASE: 1s/div</span> | 
                        <span className="text-emerald-400">TRIG: AUTO (0.15A)</span>
                      </div>
                    <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] font-mono text-blue-400">
                      {chartData.length} live pts
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Live stream visualizer of overall current, individual appliance traces, and harmonic FFT spectrum
                  </p>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* DSO Mode Switcher: Waveform vs Harmonic FFT */}
                  <div className="flex items-center rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs">
                    <button
                      onClick={() => setDsoTab("waveform")}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-bold transition-all ${
                        dsoTab === "waveform"
                          ? "bg-cyan-600 text-white shadow-sm shadow-cyan-500/30"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Waves className="h-3.5 w-3.5" />
                      <span>Waveform</span>
                    </button>
                    <button
                      onClick={() => setDsoTab("fft")}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-bold transition-all ${
                        dsoTab === "fft"
                          ? "bg-cyan-600 text-white shadow-sm shadow-cyan-500/30"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Activity className="h-3.5 w-3.5" />
                      <span>Harmonics (FFT)</span>
                    </button>
                  </div>

                  {dsoTab === "waveform" && (
                    <>
                      {/* Window Selector */}
                      <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-1 text-xs">
                        <span className="px-2 text-slate-500">Window:</span>
                        {[15, 30, 60].map((sec) => (
                          <button
                            key={sec}
                            onClick={() => setBufferSeconds(sec)}
                            className={`rounded px-2 py-1 font-medium transition-colors ${
                              bufferSeconds === sec
                                ? "bg-blue-600 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>

                      {/* Clear History Button */}
                      <button
                        onClick={handleClearChart}
                        className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-400 transition-colors hover:border-red-500/40 hover:text-red-400"
                        title="Clear chart buffer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Clear</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {dsoTab === "fft" ? (
                <div className="mt-2">
                  <HarmonicAnalyzer
                    totalCurrent={totalCurrent}
                    totalPower={totalPower}
                    activeAppliance={mlInference.predicted_appliance || "Standby"}
                    harmonics={harmonics}
                  />
                </div>
              ) : (
                <>
                  {/* Trace Filters */}
                  <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
                    <span className="text-xs font-semibold text-slate-400">Traces:</span>

                    {/* Total Line Toggle */}
                    <button
                      onClick={() => toggleLineVisibility("total")}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                        !hiddenLines["total"]
                          ? "bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/40"
                          : "bg-slate-800/60 text-slate-500 line-through"
                      }`}
                    >
                      {!hiddenLines["total"] ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      Total Current
                    </button>

                    {/* Individual Appliance Line Toggles */}
                    {applianceKeys.map((name) => {
                      const meta = getApplianceMeta(name);
                      const isHidden = hiddenLines[name];

                      return (
                        <button
                          key={`toggle-${name}`}
                          onClick={() => toggleLineVisibility(name)}
                          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                            !isHidden
                              ? "ring-1"
                              : "bg-slate-800/60 text-slate-500 line-through"
                          }`}
                          style={{
                            backgroundColor: !isHidden ? `${meta.color}15` : undefined,
                            color: !isHidden ? meta.color : undefined,
                            borderColor: !isHidden ? `${meta.color}40` : undefined,
                          }}
                        >
                          {!isHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {name}
                        </button>
                      );
                    })}
                  </div>

                  {/* The Recharts Line Graph */}
                  <div className="h-56 w-full sm:h-80 lg:h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                        <XAxis
                          dataKey="time"
                          stroke="#64748b"
                          fontSize={11}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          stroke="#64748b"
                          fontSize={11}
                          tickLine={false}
                          unit="A"
                          domain={[0, "auto"]}
                        />
                        <Tooltip
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          content={(props: any) => (
                            <CustomTooltip active={props.active} payload={props.payload} label={props.label} />
                          )}
                        />
                        <Legend
                          verticalAlign="top"
                          height={36}
                          iconType="circle"
                          wrapperStyle={{ fontSize: "12px", paddingBottom: "10px" }}
                        />

                        {/* Total Current Line */}
                        {!hiddenLines["total"] && (
                          <Line
                            type="monotone"
                            dataKey="total"
                            name="Total Current (RMS)"
                            stroke="#3b82f6"
                            strokeWidth={2.5}
                            dot={false}
                            activeDot={{ r: 5, fill: "#3b82f6" }}
                            isAnimationActive={false}
                          />
                        )}

                        {/* Individual Appliance Lines */}
                        {applianceKeys.map((name) => {
                          if (hiddenLines[name]) return null;
                          const meta = getApplianceMeta(name);

                          return (
                            <Line
                              key={`line-${name}`}
                              type="monotone"
                              dataKey={name}
                              name={name}
                              stroke={meta.color}
                              strokeWidth={1.75}
                              dot={false}
                              strokeDasharray={name.toLowerCase().includes("fan") || name.toLowerCase().includes("fridge") ? "4 2" : undefined}
                              activeDot={{ r: 4, fill: meta.color }}
                              isAnimationActive={false}
                            />
                          );
                        })}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </section>
              </div>
            )}

            {/* Subsystem 3: Edge TinyML & Machine Health Diagnostics */}
            {engTab === "ml" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Industrial Analytics, Cost, Carbon & Edge Latency Row */}
            <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {/* Real-Time Billing & Energy Consumption */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Energy & Live Cost
                  </span>
                  <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400 ring-1 ring-blue-500/20">
                    <Coins className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    ₹{(analytics.cost_inr ?? 0).toFixed(2)}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 font-mono">
                    ({(analytics.energy_kwh ?? 0).toFixed(4)} kWh)
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {todTariff.slot} Tariff: ₹{(todTariff.rate_inr ?? 7.50).toFixed(2)} / kWh
                </p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2.5">
                  <span>Projected Monthly:</span>
                  <span className="font-mono font-bold text-slate-200">
                    ₹{(analytics.projected_monthly_inr ?? 0).toFixed(0)} / mo
                  </span>
                </div>
              </div>

              {/* Carbon Footprint / Eco Impact */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Carbon Footprint
                  </span>
                  <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400 ring-1 ring-blue-500/20">
                    <Leaf className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {(analytics.carbon_g ?? 0).toFixed(1)}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">g CO₂</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Grid factor: 0.82 kg CO₂/kWh</p>
                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400 border-t border-slate-800 pt-2.5">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="font-medium text-slate-300">Active Carbon Audit Stream</span>
                </div>
              </div>

              {/* Edge TinyML Latency Benchmark */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Edge TinyML Latency
                  </span>
                  <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400 ring-1 ring-blue-500/20">
                    <Timer className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {benchmark.inference_latency_us ?? 14}
                  </span>
                  <span className="text-sm font-semibold text-blue-400">µs</span>
                  <span className="text-[10px] text-slate-500">(0.014 ms)</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Xtensa Dual-Core 240MHz (ESP32)</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2.5">
                  <span>{benchmark.free_heap_kb ? "ESP32 Free Heap:" : "Zero Cloud Dependency:"}</span>
                  <span className="font-semibold text-blue-400">
                    {benchmark.free_heap_kb ? `${benchmark.free_heap_kb} KB Free` : "100% On-Chip"}
                  </span>
                </div>
              </div>

              {/* Predictive Maintenance & Anomaly Detection */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Predictive Health
                  </span>
                  <div
                    className={`rounded-lg p-2 ${
                      maintenance.bearing_fault
                        ? "bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/30"
                        : "bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30"
                    }`}
                  >
                    {maintenance.bearing_fault ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <ShieldCheck className="h-5 w-5" />
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {maintenance.health_score ?? 100}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">%</span>
                </div>

                {/* 10-Segment LED Vibration Health Bar */}
                <div className="mt-2.5 flex items-center gap-1" title={`Vibration Health Index: ${maintenance.health_score ?? 100}%`}>
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const score = maintenance.health_score ?? 100;
                    const isLit = score >= (idx + 1) * 10 - 5;
                    const isAlertZone = idx < 6;
                    const isWarningZone = idx >= 6 && idx < 8;
                    return (
                      <div
                        key={`eng-health-seg-${idx}`}
                        className={`h-1.5 flex-1 rounded-sm transition-all duration-300 ${
                          !isLit
                            ? "bg-slate-800"
                            : isAlertZone
                            ? "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.7)]"
                            : isWarningZone
                            ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]"
                            : "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]"
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="mt-1 text-xs text-slate-500 truncate" title={maintenance.anomaly_status}>
                  {maintenance.anomaly_status ?? "Optimal Operation"}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-[11px] border-t border-slate-800 pt-2.5">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      maintenance.bearing_fault ? "bg-amber-400 animate-ping" : "bg-emerald-400"
                    }`}
                  />
                  <span className={maintenance.bearing_fault ? "text-amber-300 font-semibold" : "text-emerald-300"}>
                    {maintenance.bearing_fault ? "Mechanical Bearing Alert" : "Sensor Fusion: Verified"}
                  </span>
                </div>
              </div>
            </section>
                {/* ISO 10816 Predictive Vibration Severity & Remaining Useful Life (RUL) Section */}
            <section className="mb-6">
              <PredictiveMaintenanceRUL
                healthScore={maintenance.health_score ?? 100}
                bearingFault={maintenance.bearing_fault ?? false}
                vibrationMagnitudeG={imu.vibration_magnitude_g ?? 1.0}
                gyroYDps={imu.gyro_y_dps ?? 0.0}
                runtimeStr={dutyCycles["Ceiling Fan"]?.runtime_str ?? "0m"}
              />
            </section>
                {/* MPU-6050 Accelerometer & Multi-Sensor Fusion Section */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-sm backdrop-blur-md sm:p-6">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20">
                    <Waves className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
                        MPU-6050 Multi-Sensor Fusion & Vibration Telemetry
                      </h2>
                      <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        I2C Node (0x68)
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Fuses Electrical Current (ΔI) with Mechanical Vibration (a_xyz, ω_xyz) for on-chip TinyML classification
                    </p>
                  </div>
                </div>

                {/* TinyML Edge Inference Badge */}
                <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs">
                  <Cpu className="h-4 w-4 text-blue-400" />
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase text-slate-500">Active Inference</span>
                    <span className="font-semibold text-blue-300">
                      {mlInference.predicted_appliance ?? "Standby"} ({((mlInference.confidence ?? 1.0) * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* 3-Axis Accelerometer */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                      <Compass className="h-4 w-4 text-blue-400" />
                      3-Axis Accelerometer
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Unit: g (9.81 m/s²)</span>
                  </div>
                  <div className="space-y-2.5 font-mono text-xs">
                    <div>
                      <div className="flex justify-between text-slate-400">
                        <span>X-Axis (ax):</span>
                        <span className="font-bold text-white">{(imu.accel_x_g ?? 0).toFixed(3)} g</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${Math.min(Math.max(((imu.accel_x_g ?? 0) + 2) / 4, 0), 1) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400">
                        <span>Y-Axis (ay):</span>
                        <span className="font-bold text-white">{(imu.accel_y_g ?? 0).toFixed(3)} g</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${Math.min(Math.max(((imu.accel_y_g ?? 0) + 2) / 4, 0), 1) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400">
                        <span>Z-Axis (az):</span>
                        <span className="font-bold text-white">{(imu.accel_z_g ?? 1.0).toFixed(3)} g</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${Math.min(Math.max(((imu.accel_z_g ?? 1.0) + 2) / 4, 0), 1) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3-Axis Gyroscope */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                      <Activity className="h-4 w-4 text-blue-400" />
                      3-Axis Gyroscope
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Unit: °/s (dps)</span>
                  </div>
                  <div className="space-y-2.5 font-mono text-xs">
                    <div>
                      <div className="flex justify-between text-slate-400">
                        <span>Gyro X (gx):</span>
                        <span className="font-bold text-white">{(imu.gyro_x_dps ?? 0).toFixed(2)} °/s</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${Math.min(Math.max(((imu.gyro_x_dps ?? 0) + 250) / 500, 0), 1) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400">
                        <span className="flex items-center gap-1">
                          Gyro Y (gy):
                          <span className="text-[10px] text-amber-400 font-sans" title="Ceiling Fan Trigger Threshold (<= -0.58 °/s)">
                            ★ Fan Trigger
                          </span>
                        </span>
                        <span className={`font-bold ${(imu.gyro_y_dps ?? 0) <= -0.58 ? "text-amber-400" : "text-white"}`}>
                          {(imu.gyro_y_dps ?? 0).toFixed(2)} °/s
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full transition-all duration-300 ${(imu.gyro_y_dps ?? 0) <= -0.58 ? "bg-amber-400" : "bg-blue-500"}`}
                          style={{ width: `${Math.min(Math.max(((imu.gyro_y_dps ?? 0) + 250) / 500, 0), 1) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400">
                        <span>Gyro Z (gz):</span>
                        <span className="font-bold text-white">{(imu.gyro_z_dps ?? 0).toFixed(2)} °/s</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${Math.min(Math.max(((imu.gyro_z_dps ?? 0) + 250) / 500, 0), 1) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Resultant Vibration & Motor Status */}
                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                        <Waves className="h-4 w-4 text-blue-400" />
                        Vibration Magnitude
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">|a| = √(ax²+ay²+az²)</span>
                    </div>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-extrabold text-white">
                        {(imu.vibration_magnitude_g ?? 1.0).toFixed(3)}
                      </span>
                      <span className="text-sm font-semibold text-blue-400">g</span>
                    </div>

                    <div className="mt-3">
                      <div className="text-[11px] text-slate-500 mb-1">Mechanical Oscillation State:</div>
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                          (imu.gyro_y_dps ?? 0) <= -0.58 || Math.abs((imu.vibration_magnitude_g ?? 1.0) - 1.0) > 0.08
                            ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                            : "bg-slate-800 text-slate-300 ring-slate-700"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            (imu.gyro_y_dps ?? 0) <= -0.58 || Math.abs((imu.vibration_magnitude_g ?? 1.0) - 1.0) > 0.08
                              ? "animate-ping bg-amber-400"
                              : "bg-emerald-400"
                          }`}
                        />
                        {(imu.gyro_y_dps ?? 0) <= -0.58
                          ? "Ceiling Fan Motor Oscillation"
                          : Math.abs((imu.vibration_magnitude_g ?? 1.0) - 1.0) > 0.08
                          ? "High Mechanical Vibration"
                          : "Low Noise / Static Platform"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                    <span className="text-slate-300 font-medium">Why IMU fusion matters:</span> Allows TinyML to distinguish between inductive motorized loads (Ceiling Fan) and purely electronic loads (Fast Charger) at matching current draws.
                  </div>
                </div>
              </div>
            </section>
                {/* Explainable AI (XAI) Decision Tree Inspector (Google Stitch / M3 Style) */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-sm backdrop-blur-md sm:p-6">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20">
                    <GitBranch className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
                        Explainable AI (XAI) — On-Chip Decision Tree Trace
                      </h2>
                      <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-300">
                        {benchmark.inference_latency_us ?? 14} µs Latency
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Live execution path of on-device C decision tree (<code className="text-blue-300 font-mono">inference.h</code>). Zero dynamic heap, 100% deterministic on ESP32.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                  <span className="rounded-full bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-300 border border-slate-700/60">
                    Model: {mlInference.model || "TinyML Tree"}
                  </span>
                </div>
              </div>

              {/* Dynamic Tree Traversal Canvas */}
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5 overflow-x-auto">
                <div className="min-w-[700px] space-y-4">
                  {/* Live Input Feature Vectors */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 font-semibold uppercase text-[10px]">Active Feature Vector:</span>
                      <span className="text-blue-300">ΔI: <strong className="text-white">{(totalCurrent > 0.1 ? (events[0]?.delta_i_a || totalCurrent) : 0.0).toFixed(2)} A</strong></span>
                      <span className="text-slate-600">|</span>
                      <span className="text-blue-300">Gyro ω_y: <strong className="text-white">{(imu.gyro_y_dps ?? 0.0).toFixed(2)} °/s</strong></span>
                      <span className="text-slate-600">|</span>
                      <span className="text-blue-300">|a| Mag: <strong className="text-white">{(imu.vibration_magnitude_g ?? 1.0).toFixed(2)} g</strong></span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Predicted: <strong className="text-emerald-400 font-bold">{mlInference.predicted_appliance ?? "Standby"}</strong>
                    </div>
                  </div>

                  {/* 3-Stage Connected Explainable AI Flow */}
                  <div className="grid grid-cols-1 md:grid-cols-11 gap-2 items-center">
                    {/* Node 1: Standby Gate */}
                    {(() => {
                      const curDelta = totalCurrent > 0.1 ? (events[0]?.delta_i_a || totalCurrent) : 0.0;
                      const isStandbyBranch = curDelta <= 0.1125;
                      return (
                        <div className={`col-span-1 md:col-span-3 p-3.5 rounded-xl border transition-all shadow-sm ${
                          isStandbyBranch
                            ? "border-emerald-500/70 bg-emerald-950/25 ring-2 ring-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                            : "border-slate-800 bg-slate-900/40 opacity-70"
                        }`}>
                          <div className="flex items-center justify-between text-[11px] mb-2 font-mono">
                            <span className="text-slate-500 font-semibold">STAGE 1</span>
                            <span className={isStandbyBranch ? "text-emerald-400 font-bold" : "text-slate-400"}>
                              {isStandbyBranch ? "TERMINAL (LEAF)" : "BYPASS ➔"}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-white mb-1">Quiescent Gate</h4>
                          <p className="text-[11px] font-mono text-slate-400 mb-2">f[1] ≤ 0.1125 A</p>
                          <div className="text-[10px] rounded bg-slate-950/80 p-2 border border-slate-800/80 font-mono tabular-nums space-y-1">
                            <div>Input: {curDelta.toFixed(3)} A</div>
                            <div className={isStandbyBranch ? "text-emerald-300 font-bold" : "text-slate-500"}>
                              Result: {isStandbyBranch ? "TRUE ➔ Standby(3)" : "FALSE ➔ Test Stage 2"}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Connector Bridge 1 -> 2 */}
                    {(() => {
                      const curDelta = totalCurrent > 0.1 ? (events[0]?.delta_i_a || totalCurrent) : 0.0;
                      const isBypassedToStage2 = curDelta > 0.1125;
                      return (
                        <div className="col-span-1 hidden md:flex flex-col items-center justify-center gap-1 py-2">
                          <span className={`text-[9px] font-mono font-bold uppercase ${isBypassedToStage2 ? "text-blue-400" : "text-slate-600"}`}>
                            {isBypassedToStage2 ? "ACTIVE" : "OFF"}
                          </span>
                          <div className={`p-1.5 rounded-full transition-all ${
                            isBypassedToStage2
                              ? "bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/50 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.4)]"
                              : "text-slate-700 bg-slate-900 border border-slate-800"
                          }`}>
                            <ChevronRight className="h-4 w-4" />
                          </div>
                          <span className="text-[8px] font-mono text-slate-500 tabular-nums">&gt;0.11A</span>
                        </div>
                      );
                    })()}

                    {/* Node 2: Thermal Split */}
                    {(() => {
                      const curDelta = totalCurrent > 0.1 ? (events[0]?.delta_i_a || totalCurrent) : 0.0;
                      const isStandby = curDelta <= 0.1125;
                      const isIronBranch = !isStandby && curDelta > 2.7525;
                      const isSubtree = !isStandby && curDelta <= 2.7525;

                      return (
                        <div className={`col-span-1 md:col-span-3 p-3.5 rounded-xl border transition-all shadow-sm ${
                          isIronBranch
                            ? "border-amber-500/70 bg-amber-950/25 ring-2 ring-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                            : isSubtree
                            ? "border-blue-500/60 bg-blue-950/20 ring-1 ring-blue-500/40"
                            : "border-slate-800 bg-slate-900/40 opacity-50"
                        }`}>
                          <div className="flex items-center justify-between text-[11px] mb-2 font-mono">
                            <span className="text-slate-500 font-semibold">STAGE 2</span>
                            <span className={isIronBranch ? "text-amber-400 font-bold" : isSubtree ? "text-blue-400 font-bold" : "text-slate-400"}>
                              {isIronBranch ? "IRON TERMINAL" : isSubtree ? "SUBTREE ➔" : "IDLE"}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-white mb-1">Thermal Load Split</h4>
                          <p className="text-[11px] font-mono text-slate-400 mb-2">f[1] ≤ 2.7525 A</p>
                          <div className="text-[10px] rounded bg-slate-950/80 p-2 border border-slate-800/80 font-mono tabular-nums space-y-1">
                            <div>Input: {curDelta.toFixed(3)} A</div>
                            <div className={isIronBranch ? "text-amber-300 font-bold" : isSubtree ? "text-blue-300 font-semibold" : "text-slate-500"}>
                              Result: {isIronBranch ? "FALSE ➔ Electric Iron(1)" : isSubtree ? "TRUE ➔ Test Stage 3" : "--"}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Connector Bridge 2 -> 3 */}
                    {(() => {
                      const curDelta = totalCurrent > 0.1 ? (events[0]?.delta_i_a || totalCurrent) : 0.0;
                      const isStandby = curDelta <= 0.1125;
                      const isSubtree = !isStandby && curDelta <= 2.7525;
                      return (
                        <div className="col-span-1 hidden md:flex flex-col items-center justify-center gap-1 py-2">
                          <span className={`text-[9px] font-mono font-bold uppercase ${isSubtree ? "text-sky-400" : "text-slate-600"}`}>
                            {isSubtree ? "FUSION" : "OFF"}
                          </span>
                          <div className={`p-1.5 rounded-full transition-all ${
                            isSubtree
                              ? "bg-sky-500/20 text-sky-400 ring-1 ring-sky-500/50 animate-pulse shadow-[0_0_8px_rgba(56,189,248,0.4)]"
                              : "text-slate-700 bg-slate-900 border border-slate-800"
                          }`}>
                            <ChevronRight className="h-4 w-4" />
                          </div>
                          <span className="text-[8px] font-mono text-slate-500">Kinetic</span>
                        </div>
                      );
                    })()}

                    {/* Node 3: Kinetic Gyro Fusion */}
                    {(() => {
                      const curDelta = totalCurrent > 0.1 ? (events[0]?.delta_i_a || totalCurrent) : 0.0;
                      const curGyroY = imu.gyro_y_dps ?? 0.0;
                      const isStandby = curDelta <= 0.1125;
                      const isSubtree = !isStandby && curDelta <= 2.7525;
                      const isFan = isSubtree && curGyroY <= -0.5850;
                      const isCharger = isSubtree && curGyroY > -0.5850;

                      return (
                        <div className={`col-span-1 md:col-span-3 p-3.5 rounded-xl border transition-all shadow-sm ${
                          isFan
                            ? "border-sky-500/70 bg-sky-950/25 ring-2 ring-sky-500/40 shadow-[0_0_12px_rgba(56,189,248,0.25)]"
                            : isCharger
                            ? "border-indigo-400/70 bg-indigo-950/25 ring-2 ring-indigo-400/40 shadow-[0_0_12px_rgba(129,140,248,0.25)]"
                            : "border-slate-800 bg-slate-900/40 opacity-50"
                        }`}>
                          <div className="flex items-center justify-between text-[11px] mb-2 font-mono">
                            <span className="text-slate-500 font-semibold">STAGE 3 (FUSION)</span>
                            <span className={isFan ? "text-sky-400 font-bold" : isCharger ? "text-indigo-300 font-bold" : "text-slate-400"}>
                              {isFan ? "MOTOR FUSION" : isCharger ? "SMPS FUSION" : "IDLE"}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-white mb-1">IMU Gyro-Y Split</h4>
                          <p className="text-[11px] font-mono text-slate-400 mb-2">f[6] ≤ -0.5850 °/s</p>
                          <div className="text-[10px] rounded bg-slate-950/80 p-2 border border-slate-800/80 font-mono tabular-nums space-y-1">
                            <div>Input: {curGyroY.toFixed(3)} °/s</div>
                            <div className={isFan ? "text-sky-300 font-bold" : isCharger ? "text-indigo-200 font-bold" : "text-slate-500"}>
                              Result: {isFan ? "TRUE ➔ Ceiling Fan(0)" : isCharger ? "FALSE ➔ Fast Charger(2)" : "--"}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Explainable AI Verification Summary Box */}
                  <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-800 bg-slate-900/60 text-xs">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <p className="text-slate-300">
                      <strong className="text-white">Why Multi-Sensor Disambiguation Succeeded:</strong>{" "}
                      {appliances["Electric Iron"]?.state === "ON"
                        ? "Current jump (ΔI > 2.75A) unambiguously identified high-wattage resistive heating without needing vibration cues."
                        : appliances["Ceiling Fan"]?.state === "ON"
                        ? "Electrical current overlap with Fast Charger (~0.2-0.4A) was resolved deterministically by detecting motor kinetic rotation (ω_y ≤ -0.585 °/s)."
                        : appliances["Fast Charger"]?.state === "ON"
                        ? "Low current jump (~0.24A) combined with static gyro (ω_y > -0.585 °/s) correctly isolated electronic adapter from motor loads."
                        : "System is in quiescent standby state (ΔI ≤ 0.1125A), conserving edge computation cycles."}
                    </p>
                  </div>
                </div>
              </div>
            </section>
              </div>
            )}

            {/* Subsystem 4: Event Audit Trail & Compliance Reports */}
            {engTab === "audit" && (
              <div className="space-y-6 animate-in fade-in duration-150">
                {/* Event Audit Trail Table, Print Report & CSV Export */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-sm backdrop-blur-md sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
                        Chronological Event Audit Trail
                      </h2>
                      <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs font-mono text-slate-300">
                        {events.length} logged events
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Real-time edge event log capturing Delta-I transitions, TinyML inference latency, and diagnostics
                    </p>
                  </div>
                </div>

                {/* Action Buttons: Print Report + CSV Export */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handlePrintShiftReport}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 shadow-sm transition-all hover:bg-slate-800 hover:text-white active:scale-95"
                    title="Generate printable shift audit report"
                  >
                    <Printer className="h-4 w-4 text-blue-400" />
                    <span>Print Shift Summary</span>
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm ring-1 ring-blue-500/40 transition-all hover:bg-blue-500 active:scale-95"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export Audit CSV</span>
                  </button>

                  <button
                    onClick={() => setIsAuditModalOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-300 shadow-sm transition-all hover:bg-emerald-900/50 hover:border-emerald-400 active:scale-95"
                    title="Generate official ISO 50001 Certified Audit Certificate"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span>ISO 50001 Handover Report</span>
                  </button>
                </div>
              </div>

              {events.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-slate-500">
                  <p className="text-xs">No state transition events logged yet. Move the dial in Wokwi to generate events.</p>
                </div>
              ) : (
                <div>
                  <div className="flex sm:hidden items-center justify-end gap-1 text-[10px] text-slate-500 font-mono mb-1.5">
                    <span>← Scroll table horizontally →</span>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="border-b border-slate-800 bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-3 sm:px-4 py-3">#</th>
                          <th className="px-3 sm:px-4 py-3">Timestamp</th>
                          <th className="px-3 sm:px-4 py-3">Detected Appliance</th>
                          <th className="px-3 sm:px-4 py-3">ΔI</th>
                          <th className="px-3 sm:px-4 py-3">Current</th>
                          <th className="px-3 sm:px-4 py-3">Power</th>
                          <th className="px-3 sm:px-4 py-3">Vibration</th>
                          <th className="px-3 sm:px-4 py-3">Latency</th>
                          <th className="px-3 sm:px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                        {events.slice().reverse().map((ev) => (
                          <tr key={`ev-${ev.id}`} className="transition-colors hover:bg-slate-900/50">
                            <td className="px-3 sm:px-4 py-2 text-slate-500">{ev.id}</td>
                            <td className="px-3 sm:px-4 py-2 text-slate-400">
                              {new Date(ev.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="px-3 sm:px-4 py-2 font-sans font-bold text-white">
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                ev.appliance === "Electric Iron"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : ev.appliance === "Ceiling Fan"
                                  ? "bg-blue-500/15 text-blue-300"
                                  : ev.appliance === "Fast Charger"
                                  ? "bg-slate-800 text-slate-300"
                                  : "bg-slate-800 text-slate-400"
                              }`}>
                                {ev.appliance}
                              </span>
                            </td>
                            <td className="px-3 sm:px-4 py-2 text-blue-400">{ev.delta_i_a > 0 ? `+${ev.delta_i_a.toFixed(2)}` : ev.delta_i_a.toFixed(2)} A</td>
                            <td className="px-3 sm:px-4 py-2 text-white">{ev.current_a.toFixed(2)} A</td>
                            <td className="px-3 sm:px-4 py-2 text-slate-300">{ev.power_w.toFixed(0)} W</td>
                            <td className="px-3 sm:px-4 py-2 text-slate-300">{ev.vibration_g.toFixed(3)} g</td>
                            <td className="px-3 sm:px-4 py-2 text-slate-400">{ev.latency_us} µs</td>
                            <td className="px-3 sm:px-4 py-2 font-sans">
                              <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ${
                                ev.health_status.includes("Alert") || ev.health_status.includes("Abnormal")
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-emerald-500/10 text-emerald-300"
                              }`}>
                                {ev.health_status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

        {/* Remote Load Shedding Audit History Log (SQLite Persisted) */}
        {recentAudits.length > 0 && (
          <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-sm print:hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Remote Breaker Control & Load-Shedding Audit Log (SQLite)
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">Immutable Edge Contactor History</span>
            </div>
            <div className="flex sm:hidden items-center justify-end gap-1 text-[10px] text-slate-500 font-mono mb-1">
              <span>← Scroll table horizontally →</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 text-[11px]">
                    <th className="py-2 px-3">Timestamp (UTC)</th>
                    <th className="py-2 px-3">Command ID</th>
                    <th className="py-2 px-3">Action</th>
                    <th className="py-2 px-3">Operator</th>
                    <th className="py-2 px-3">Contactor State</th>
                    <th className="py-2 px-3">Latency</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentAudits.map((a) => (
                    <tr key={`audit-${a.id}`} className="hover:bg-slate-850/50">
                      <td className="py-2 px-3 text-slate-400">{new Date(a.timestamp).toLocaleTimeString()}</td>
                      <td className="py-2 px-3 text-blue-400">{a.command_id}</td>
                      <td className="py-2 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${a.action === "TRIP" ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30" : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30"}`}>
                          {a.action}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-300 font-sans">{a.operator}</td>
                      <td className="py-2 px-3 text-slate-300">{a.breaker_status}</td>
                      <td className="py-2 px-3 text-slate-400">{a.execution_time_ms} ms</td>
                      <td className="py-2 px-3 text-emerald-400 font-bold">{a.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Remote Load Shedding Confirmation Modal Dialog */}
        {showTripModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6 shadow-2xl animate-in fade-in duration-200">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${tripAction === "TRIP" ? "bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/30" : "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30"}`}>
                  <AlertOctagon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {tripAction === "TRIP" ? "Confirm Emergency Load Shedding" : "Confirm Mains Power Restoration"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {tripAction === "TRIP" ? "Remote Contactor Trip Sequence" : "Breaker Re-Arm Sequence"}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-300 space-y-2">
                <p>
                  {tripAction === "TRIP"
                    ? "WARNING: Triggering this command will immediately disengage the mains relay on the ESP32 edge node (GPIO 2). Power to all branch circuits will be disconnected."
                    : "Re-arming the breaker will re-engage the mains contactor, restoring line voltage to all branch circuits."}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500">Target Node:</span>{" "}
                    <strong className={activeSource === "hardware" ? "text-emerald-400" : "text-cyan-400"}>
                      {activeSource === "hardware" ? "esp32-hardware-01 (Real)" : "esp32-wokwi-01 (Sim)"}
                    </strong>
                  </div>
                  <div><span className="text-slate-500">Topic:</span> nilm/pushkal/control</div>
                  <div><span className="text-slate-500">Action:</span> <strong className={tripAction === "TRIP" ? "text-rose-400" : "text-emerald-400"}>{tripAction}</strong></div>
                  <div><span className="text-slate-500">Node Mode:</span> {edgeNode.mode || (activeSource === "hardware" ? "PHYSICAL_HARDWARE" : "WOKWI_SIMULATION")}</div>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Operator Identity</label>
                  <input
                    type="text"
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Security Authentication Token</label>
                  <input
                    type="password"
                    value={authToken}
                    placeholder="Enter control passphrase..."
                    onChange={(e) => setAuthToken(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-slate-500">
                    Verified by Render backend (`NILM_CONTROL_SECRET`). Never stored in client code.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowTripModal(false)}
                  disabled={isControlling}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmTrip}
                  disabled={isControlling}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-lg transition-all ${
                    tripAction === "TRIP" ? "bg-rose-600 hover:bg-rose-500" : "bg-emerald-600 hover:bg-emerald-500"
                  } disabled:opacity-50`}
                >
                  {isControlling && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  {tripAction === "TRIP" ? "Execute Load Shedding" : "Restore Mains Power"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Printable Executive Shift Summary Handover Section (Triggered via Print) */}
        <section className="hidden print:block p-8 bg-white text-black font-sans">
          <div className="border-b-2 border-black pb-4 mb-6">
            <h1 className="text-2xl font-bold uppercase tracking-tight">AIoT NILM Shift Handover & Electrical Audit Report</h1>
            <p className="text-sm text-gray-600 mt-1">Generated: {new Date().toLocaleString()} | Facility Sector A</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
            <div className="border p-3 rounded">
              <span className="font-bold">Total Energy Consumed:</span> {(analytics.energy_kwh ?? 0).toFixed(4)} kWh
            </div>
            <div className="border p-3 rounded">
              <span className="font-bold">Total Session Cost:</span> ₹{(analytics.cost_inr ?? 0).toFixed(2)} ({todTariff.slot} Tariff)
            </div>
            <div className="border p-3 rounded">
              <span className="font-bold">Peak Demand:</span> {peakDemandKw.toFixed(3)} kW
            </div>
            <div className="border p-3 rounded">
              <span className="font-bold">Total Carbon Emitted:</span> {(analytics.carbon_g ?? 0).toFixed(1)} g CO₂
            </div>
          </div>

          <h3 className="font-bold text-base mb-2">Appliance Running Hours & Duty Cycles:</h3>
          <table className="w-full text-left text-xs border mb-6">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="p-2">Appliance</th>
                <th className="p-2">Status</th>
                <th className="p-2">Running Time</th>
                <th className="p-2">Duty Cycle (%)</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(dutyCycles).map(([name, duty]) => (
                <tr key={`print-${name}`} className="border-b">
                  <td className="p-2 font-semibold">{name}</td>
                  <td className="p-2">{appliances[name]?.state ?? "OFF"}</td>
                  <td className="p-2 font-mono">{duty.runtime_str}</td>
                  <td className="p-2 font-mono">{duty.duty_cycle_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-12 flex justify-between text-xs pt-8 border-t">
            <div>
              <p className="font-bold">Facility Operations Engineer</p>
              <div className="mt-8 border-b border-black w-48"></div>
              <p className="mt-1 text-gray-500">Sign & Stamp</p>
            </div>
            <div>
              <p className="font-bold">Energy Audit Supervisor</p>
              <div className="mt-8 border-b border-black w-48"></div>
              <p className="mt-1 text-gray-500">Sign & Stamp</p>
            </div>
          </div>
        </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Scenario Testbench Modal */}
      <ScenarioTestbench
        isOpen={isTestbenchOpen}
        onClose={() => setIsTestbenchOpen(false)}
        activeScenarioKey={activeScenarioKey}
        onSelectScenario={handleSelectScenario}
      />

      {/* Gridvibe Copilot Drawer / Modal */}
      <GridvibeCopilot
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        telemetryContext={{
          voltage,
          totalCurrent,
          totalPower,
          activeAppliance: mlInference.predicted_appliance || "Standby",
          todTariffSlot: todTariff.slot || "NORMAL",
          todTariffRate: todTariff.rate_inr || 7.50,
          bearingFault: maintenance.bearing_fault || false,
          healthScore: maintenance.health_score || 100,
          gyroY: imu.gyro_y_dps || 0.0,
          latencyUs: benchmark.inference_latency_us || 14,
        }}
      />

      {/* ISO 50001 Energy Audit & Handover Certificate Modal */}
      <EnergyAuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        auditData={{
          energyKwh: analytics.energy_kwh ?? 0,
          costInr: analytics.cost_inr ?? 0,
          peakDemandKw: peakDemandKw ?? 0,
          carbonG: analytics.carbon_g ?? 0,
          tariffSlot: todTariff.slot ?? "NORMAL",
          tariffRate: todTariff.rate_inr ?? 7.50,
          appliances,
          dutyCycles,
          timestamp: lastUpdated || new Date().toLocaleTimeString(),
        }}
      />
    </div>
  );
}
