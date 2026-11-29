import { z } from "zod";

export const heaterModeSchema = z.enum([
  "off",
  "vacation",
  "energySaver",
  "highDemand",
  "electric",
  "heatPump",
]);

export const espClimateModeSchema = z.enum(["off", "heat"]);
export const espClimateActionSchema = z.enum([
  "idle",
  "heating",
  "cooling",
  "drying",
  "fan",
  "preheating",
]);
export const espHeatingElementStateSchema = z.enum([
  "Off",
  "Upper Element",
  "Lower Element",
  "Both",
]);
export const espVacationStateSchema = z.enum(["Off", "Permanent"]);

export const heaterSnapshotSchema = z.object({
  upperTankTempF: z.number().optional(),
  lowerTankTempF: z.number().optional(),
  setpointF: z.number().optional(),
  currentTankTempF: z.number().optional(),
  mode: heaterModeSchema.optional(),
  espMode: espClimateModeSchema.optional(),
  espPreset: z.string().optional(),
  climateAction: espClimateActionSchema.optional(),
  vacationState: espVacationStateSchema.optional(),
  upperElementOn: z.boolean().optional(),
  lowerElementOn: z.boolean().optional(),
  compressorOn: z.boolean().optional(),
  hotWaterAvailablePercent: z.number().min(0).max(100).optional(),
  powerW: z.number().min(0).optional(),
  currentA: z.number().min(0).optional(),
  totalEnergyKwh: z.number().min(0).optional(),
  suctionTempF: z.number().optional(),
  evaporatorTempF: z.number().optional(),
  ambientTempF: z.number().optional(),
  dischargeTempF: z.number().optional(),
  expansionValvePosition: z.number().min(0).max(100).optional(),
  compressorRuntimeHours: z.number().min(0).optional(),
  fanLowSpeedRuntimeHours: z.number().min(0).optional(),
  fanHighSpeedRuntimeHours: z.number().min(0).optional(),
  upperHeatingElementRuntimeHours: z.number().min(0).optional(),
  lowerHeatingElementRuntimeHours: z.number().min(0).optional(),
  wifiSignalDbm: z.number().optional(),
  activeAlerts: z.number().int().min(0).optional(),
  alarm1: z.string().optional(),
  alarm2: z.string().optional(),
  alarm3: z.string().optional(),
  alarm4: z.string().optional(),
  alarmHistory1: z.string().optional(),
  alarmHistory2: z.string().optional(),
  modelNumber: z.string().optional(),
  serialNumber: z.string().optional(),
  softwareVersion: z.string().optional(),
  unitType: z.string().optional(),
  fanSpeed: z.string().optional(),
  beepOnAlarm: z.boolean().optional(),
  screenAdjustmentLock: z.boolean().optional(),
  screenUnitCelsius: z.boolean().optional(),
  heatingElementState: espHeatingElementStateSchema.optional(),
  microcontrollerConnected: z.boolean().optional(),
  online: z.boolean().optional(),
  receivedAt: z.iso.datetime(),
});

export type HeaterMode =
  "off" | "vacation" | "energySaver" | "highDemand" | "electric" | "heatPump";

export type EspClimateMode = "off" | "heat";

export type EspClimateAction =
  "idle" | "heating" | "cooling" | "drying" | "fan" | "preheating";

export type EspHeatingElementState =
  "Off" | "Upper Element" | "Lower Element" | "Both";

export type EspVacationState = "Off" | "Permanent";

export interface HeaterSnapshot {
  upperTankTempF?: number;
  lowerTankTempF?: number;
  setpointF?: number;
  currentTankTempF?: number;
  mode?: HeaterMode;
  espMode?: EspClimateMode;
  espPreset?: string;
  climateAction?: EspClimateAction;
  vacationState?: EspVacationState;
  upperElementOn?: boolean;
  lowerElementOn?: boolean;
  compressorOn?: boolean;
  hotWaterAvailablePercent?: number;
  powerW?: number;
  currentA?: number;
  totalEnergyKwh?: number;
  suctionTempF?: number;
  evaporatorTempF?: number;
  ambientTempF?: number;
  dischargeTempF?: number;
  expansionValvePosition?: number;
  compressorRuntimeHours?: number;
  fanLowSpeedRuntimeHours?: number;
  fanHighSpeedRuntimeHours?: number;
  upperHeatingElementRuntimeHours?: number;
  lowerHeatingElementRuntimeHours?: number;
  wifiSignalDbm?: number;
  activeAlerts?: number;
  alarm1?: string;
  alarm2?: string;
  alarm3?: string;
  alarm4?: string;
  alarmHistory1?: string;
  alarmHistory2?: string;
  modelNumber?: string;
  serialNumber?: string;
  softwareVersion?: string;
  unitType?: string;
  fanSpeed?: string;
  beepOnAlarm?: boolean;
  screenAdjustmentLock?: boolean;
  screenUnitCelsius?: boolean;
  heatingElementState?: EspHeatingElementState;
  microcontrollerConnected?: boolean;
  online?: boolean;
  receivedAt: string;
}

export type HeaterSnapshotField =
  | "upperTankTempF"
  | "lowerTankTempF"
  | "setpointF"
  | "currentTankTempF"
  | "mode"
  | "espMode"
  | "espPreset"
  | "climateAction"
  | "vacationState"
  | "upperElementOn"
  | "lowerElementOn"
  | "compressorOn"
  | "hotWaterAvailablePercent"
  | "powerW"
  | "currentA"
  | "totalEnergyKwh"
  | "suctionTempF"
  | "evaporatorTempF"
  | "ambientTempF"
  | "dischargeTempF"
  | "expansionValvePosition"
  | "compressorRuntimeHours"
  | "fanLowSpeedRuntimeHours"
  | "fanHighSpeedRuntimeHours"
  | "upperHeatingElementRuntimeHours"
  | "lowerHeatingElementRuntimeHours"
  | "wifiSignalDbm"
  | "activeAlerts"
  | "alarm1"
  | "alarm2"
  | "alarm3"
  | "alarm4"
  | "alarmHistory1"
  | "alarmHistory2"
  | "modelNumber"
  | "serialNumber"
  | "softwareVersion"
  | "unitType"
  | "fanSpeed"
  | "beepOnAlarm"
  | "screenAdjustmentLock"
  | "screenUnitCelsius"
  | "heatingElementState"
  | "microcontrollerConnected"
  | "online";

export interface HeaterSnapshotEnvelope {
  snapshot: HeaterSnapshot;
  complete: boolean;
  energyComplete?: boolean;
  presentFields: HeaterSnapshotField[];
  missingFields: HeaterSnapshotField[];
  staleFields: HeaterSnapshotField[];
  fieldReceivedAt: Partial<Record<HeaterSnapshotField, string>>;
  ignoredTopicCount: number;
  invalidPayloadCount: number;
  lastTopic?: string;
  lastMessageReceivedAt?: string;
}

export interface MqttMessage {
  topic: string;
  payload: string;
  receivedAt: string;
  qos: number;
  retain: boolean;
}
