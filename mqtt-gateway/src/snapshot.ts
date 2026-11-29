import type {
  EspClimateAction,
  EspClimateMode,
  EspHeatingElementState,
  EspVacationState,
  HeaterMode,
  HeaterSnapshot,
  HeaterSnapshotEnvelope,
  HeaterSnapshotField,
  MqttMessage,
} from "@rheem/shared";

export function createStateTopics(topicPrefix: string) {
  return {
  status: `${topicPrefix}/status`,
  microcontrollerConnected:
    `${topicPrefix}/binary_sensor/microcontroller_connected/state`,
  compressor:
    `${topicPrefix}/binary_sensor/compressor/state`,
  lowerTankTemp:
    `${topicPrefix}/sensor/lower_tank_temperature/state`,
  upperTankTemp:
    `${topicPrefix}/sensor/upper_tank_temperature/state`,
  power:
    `${topicPrefix}/sensor/power/state`,
  acCurrent:
    `${topicPrefix}/sensor/ac_current_rms/state`,
  energy:
    `${topicPrefix}/sensor/energy/state`,
  hotWater:
    `${topicPrefix}/sensor/hot_water/state`,
  ambientTemp:
    `${topicPrefix}/sensor/ambient_temperature/state`,
  evaporatorTemp:
    `${topicPrefix}/sensor/evaporator_temperature/state`,
  suctionTemp:
    `${topicPrefix}/sensor/suction_temperature/state`,
  dischargeTemp:
    `${topicPrefix}/sensor/discharge_temperature/state`,
  expansionValvePosition:
    `${topicPrefix}/sensor/expansion_valve_current_position/state`,
  compressorRuntime:
    `${topicPrefix}/sensor/compressor_runtime/state`,
  fanLowRuntime:
    `${topicPrefix}/sensor/fan_low_speed_runtime/state`,
  fanHighRuntime:
    `${topicPrefix}/sensor/fan_high_speed_runtime/state`,
  lowerElementRuntime:
    `${topicPrefix}/sensor/lower_heating_element_runtime/state`,
  upperElementRuntime:
    `${topicPrefix}/sensor/upper_heating_element_runtime/state`,
  heatingElementState:
    `${topicPrefix}/sensor/heating_element_state/state`,
  fanSpeed:
    `${topicPrefix}/sensor/fan_speed/state`,
  beepOnAlarm:
    `${topicPrefix}/switch/beep_on_alarm/state`,
  screenAdjustmentLock:
    `${topicPrefix}/switch/screen_adjustment_lock/state`,
  screenUnitCelsius:
    `${topicPrefix}/switch/screen_unit_in___c/state`,
  mode:
    `${topicPrefix}/sensor/mode/state`,
  modelNumber:
    `${topicPrefix}/sensor/model_number/state`,
  serialNumber:
    `${topicPrefix}/sensor/serial_number/state`,
  softwareVersion:
    `${topicPrefix}/sensor/software_version_number/state`,
  unitType:
    `${topicPrefix}/sensor/unit_type/state`,
  activeAlerts:
    `${topicPrefix}/sensor/active_alerts/state`,
  alarm1:
    `${topicPrefix}/sensor/alarm_1/state`,
  alarm2:
    `${topicPrefix}/sensor/alarm_2/state`,
  alarm3:
    `${topicPrefix}/sensor/alarm_3/state`,
  alarm4:
    `${topicPrefix}/sensor/alarm_4/state`,
  alarmHistory1:
    `${topicPrefix}/sensor/alarm_history_1/state`,
  alarmHistory2:
    `${topicPrefix}/sensor/alarm_history_2/state`,
  wifiSignal:
    `${topicPrefix}/sensor/wifi_signal_strength/state`,
  climateAction:
    `${topicPrefix}/climate/rheem_warter_heater/action/state`,
  climateCurrentTemp:
    `${topicPrefix}/climate/rheem_warter_heater/current_temperature/state`,
  climateMode:
    `${topicPrefix}/climate/rheem_warter_heater/mode/state`,
  climatePreset:
    `${topicPrefix}/climate/rheem_warter_heater/preset/state`,
  climateSetpoint:
    `${topicPrefix}/climate/rheem_warter_heater/target_temperature/state`,
  vacation:
    `${topicPrefix}/select/vacation/state`,
  } as const;
}

const completeFields: HeaterSnapshotField[] = [
  "upperTankTempF",
  "lowerTankTempF",
  "setpointF",
  "mode",
  "upperElementOn",
  "lowerElementOn",
  "compressorOn",
  "powerW",
  "currentA",
  "totalEnergyKwh",
];

const energyFields: HeaterSnapshotField[] = [
  "powerW",
  "currentA",
  "totalEnergyKwh",
  "upperElementOn",
  "lowerElementOn",
  "compressorOn",
  "upperTankTempF",
  "lowerTankTempF",
];

export class HeaterSnapshotAggregator {
  private snapshot: HeaterSnapshot = { receivedAt: new Date().toISOString() };
  private fieldReceivedAt: Partial<Record<HeaterSnapshotField, string>> = {};
  private ignoredTopicCount = 0;
  private invalidPayloadCount = 0;
  private lastTopic?: string;
  private lastMessageReceivedAt?: string;
  private readonly stateTopics;

  constructor(
    topicPrefix: string,
    private readonly freshnessMs = 180_000,
    private readonly energyFreshnessMs = 900_000,
  ) {
    this.stateTopics = createStateTopics(topicPrefix);
  }

  apply(message: MqttMessage): { accepted: boolean; field?: HeaterSnapshotField } {
    this.lastTopic = message.topic;
    this.lastMessageReceivedAt = message.receivedAt;

    const result = this.parseTopic(message);
    if (result === "ignored") {
      this.ignoredTopicCount += 1;
      return { accepted: false };
    }
    if (result === "invalid") {
      this.invalidPayloadCount += 1;
      return { accepted: false };
    }

    this.fieldReceivedAt[result.field] = message.receivedAt;
    this.snapshot.receivedAt = message.receivedAt;
    return { accepted: true, field: result.field };
  }

  getEnvelope(now = new Date()): HeaterSnapshotEnvelope {
    const presentFields = Object.keys(this.fieldReceivedAt) as HeaterSnapshotField[];
    const staleFields = presentFields.filter((field) => {
      const receivedAt = this.fieldReceivedAt[field];
      if (!receivedAt) return false;
      return now.getTime() - new Date(receivedAt).getTime() > this.freshnessMs;
    });
    const missingFields = completeFields.filter((field) => !presentFields.includes(field));
    const missingEnergyFields = energyFields.filter(
      (field) => !presentFields.includes(field),
    );
    const staleEnergyFields: HeaterSnapshotField[] = [];

    return {
      snapshot: { ...this.snapshot },
      complete:
        missingFields.length === 0 &&
        staleFields.every((field) => !completeFields.includes(field)),
      energyComplete:
        missingEnergyFields.length === 0 &&
        staleEnergyFields.length === 0,
      presentFields,
      missingFields,
      staleFields,
      fieldReceivedAt: { ...this.fieldReceivedAt },
      ignoredTopicCount: this.ignoredTopicCount,
      invalidPayloadCount: this.invalidPayloadCount,
      lastTopic: this.lastTopic,
      lastMessageReceivedAt: this.lastMessageReceivedAt,
    };
  }

  private parseTopic(
    message: MqttMessage,
  ): "ignored" | "invalid" | { field: HeaterSnapshotField } {
    const payload = message.payload.trim();
    const topic = message.topic;

    if (topic === this.stateTopics.status) {
      if (payload !== "online" && payload !== "offline") return "invalid";
      this.snapshot.online = payload === "online";
      return { field: "online" };
    }
    if (topic === this.stateTopics.microcontrollerConnected) {
      const value = parseOnOff(payload);
      if (value === undefined) return "invalid";
      this.snapshot.microcontrollerConnected = value;
      return { field: "microcontrollerConnected" };
    }
    if (topic === this.stateTopics.compressor) {
      const value = parseOnOff(payload);
      if (value === undefined) return "invalid";
      this.snapshot.compressorOn = value;
      return { field: "compressorOn" };
    }

    if (topic === this.stateTopics.lowerTankTemp) {
      return this.setNumber("lowerTankTempF", payload);
    }
    if (topic === this.stateTopics.upperTankTemp) {
      return this.setNumber("upperTankTempF", payload);
    }
    if (topic === this.stateTopics.power) {
      return this.setNumber("powerW", payload);
    }
    if (topic === this.stateTopics.acCurrent) {
      return this.setNumber("currentA", payload);
    }
    if (topic === this.stateTopics.energy) {
      return this.setNumber("totalEnergyKwh", payload);
    }
    if (topic === this.stateTopics.hotWater) {
      return this.setNumber("hotWaterAvailablePercent", payload);
    }
    if (topic === this.stateTopics.ambientTemp) {
      return this.setNumber("ambientTempF", payload);
    }
    if (topic === this.stateTopics.evaporatorTemp) {
      return this.setNumber("evaporatorTempF", payload);
    }
    if (topic === this.stateTopics.suctionTemp) {
      return this.setNumber("suctionTempF", payload);
    }
    if (topic === this.stateTopics.dischargeTemp) {
      const celsius = parseFiniteNumber(payload);
      if (celsius === undefined) return "invalid";
      this.snapshot.dischargeTempF = celsiusToFahrenheit(celsius);
      return { field: "dischargeTempF" };
    }
    if (topic === this.stateTopics.expansionValvePosition) {
      return this.setNumber("expansionValvePosition", payload);
    }
    if (topic === this.stateTopics.compressorRuntime) {
      return this.setNumber("compressorRuntimeHours", payload);
    }
    if (topic === this.stateTopics.fanLowRuntime) {
      return this.setNumber("fanLowSpeedRuntimeHours", payload);
    }
    if (topic === this.stateTopics.fanHighRuntime) {
      return this.setNumber("fanHighSpeedRuntimeHours", payload);
    }
    if (topic === this.stateTopics.lowerElementRuntime) {
      return this.setNumber("lowerHeatingElementRuntimeHours", payload);
    }
    if (topic === this.stateTopics.upperElementRuntime) {
      return this.setNumber("upperHeatingElementRuntimeHours", payload);
    }
    if (topic === this.stateTopics.wifiSignal) {
      return this.setNumber("wifiSignalDbm", payload);
    }
    if (topic === this.stateTopics.activeAlerts) {
      return this.setNumber("activeAlerts", payload);
    }

    if (topic === this.stateTopics.heatingElementState) {
      if (!isHeatingElementState(payload)) return "invalid";
      this.snapshot.heatingElementState = payload;
      this.snapshot.upperElementOn = payload === "Upper Element" || payload === "Both";
      this.snapshot.lowerElementOn = payload === "Lower Element" || payload === "Both";
      this.fieldReceivedAt.upperElementOn = message.receivedAt;
      this.fieldReceivedAt.lowerElementOn = message.receivedAt;
      return { field: "heatingElementState" };
    }

    if (topic === this.stateTopics.mode) {
      // The climate preset topic is authoritative for user-selectable modes.
      // Do not let a generic/sensor mode packet overwrite a confirmed preset.
      if (!this.snapshot.espPreset) {
        this.snapshot.mode = parseEspPresetAsMode(payload);
      }
      return { field: "mode" };
    }
    if (topic === this.stateTopics.climateMode) {
      if (payload !== "off" && payload !== "heat") return "invalid";
      this.snapshot.espMode = payload as EspClimateMode;
      return { field: "espMode" };
    }
    if (topic === this.stateTopics.climateAction) {
      const action = parseClimateAction(payload);
      if (!action) return "invalid";
      this.snapshot.climateAction = action;
      return { field: "climateAction" };
    }
    if (topic === this.stateTopics.climatePreset) {
      this.snapshot.espPreset = payload;
      this.snapshot.mode = parseEspPresetAsMode(payload);
      this.fieldReceivedAt.mode = message.receivedAt;
      return { field: "espPreset" };
    }
    if (topic === this.stateTopics.climateSetpoint) {
      const celsius = parseFiniteNumber(payload);
      if (celsius === undefined) return "invalid";
      this.snapshot.setpointF = celsiusToFahrenheit(celsius);
      return { field: "setpointF" };
    }
    if (topic === this.stateTopics.climateCurrentTemp) {
      const celsius = parseFiniteNumber(payload);
      if (celsius === undefined) return "invalid";
      this.snapshot.currentTankTempF = celsiusToFahrenheit(celsius);
      return { field: "currentTankTempF" };
    }
    if (topic === this.stateTopics.vacation) {
      if (payload !== "Off" && payload !== "Permanent") return "invalid";
      this.snapshot.vacationState = payload as EspVacationState;
      return { field: "vacationState" };
    }

    if (topic === this.stateTopics.modelNumber) {
      this.snapshot.modelNumber = payload;
      return { field: "modelNumber" };
    }
    if (topic === this.stateTopics.serialNumber) {
      this.snapshot.serialNumber = payload;
      return { field: "serialNumber" };
    }
    if (topic === this.stateTopics.softwareVersion) {
      this.snapshot.softwareVersion = payload;
      return { field: "softwareVersion" };
    }
    if (topic === this.stateTopics.unitType) {
      this.snapshot.unitType = payload;
      return { field: "unitType" };
    }
    if (topic === this.stateTopics.fanSpeed) {
      this.snapshot.fanSpeed = payload;
      return { field: "fanSpeed" };
    }
    if (topic === this.stateTopics.beepOnAlarm) {
      const value = parseOnOff(payload);
      if (value === undefined) return "invalid";
      this.snapshot.beepOnAlarm = value;
      return { field: "beepOnAlarm" };
    }
    if (topic === this.stateTopics.screenAdjustmentLock) {
      const value = parseOnOff(payload);
      if (value === undefined) return "invalid";
      this.snapshot.screenAdjustmentLock = value;
      return { field: "screenAdjustmentLock" };
    }
    if (topic === this.stateTopics.screenUnitCelsius) {
      const value = parseOnOff(payload);
      if (value === undefined) return "invalid";
      this.snapshot.screenUnitCelsius = value;
      return { field: "screenUnitCelsius" };
    }
    if (topic === this.stateTopics.alarm1) {
      this.snapshot.alarm1 = payload;
      return { field: "alarm1" };
    }
    if (topic === this.stateTopics.alarm2) {
      this.snapshot.alarm2 = payload;
      return { field: "alarm2" };
    }
    if (topic === this.stateTopics.alarm3) {
      this.snapshot.alarm3 = payload;
      return { field: "alarm3" };
    }
    if (topic === this.stateTopics.alarm4) {
      this.snapshot.alarm4 = payload;
      return { field: "alarm4" };
    }
    if (topic === this.stateTopics.alarmHistory1) {
      this.snapshot.alarmHistory1 = payload;
      return { field: "alarmHistory1" };
    }
    if (topic === this.stateTopics.alarmHistory2) {
      this.snapshot.alarmHistory2 = payload;
      return { field: "alarmHistory2" };
    }

    return "ignored";
  }

  private setNumber(
    field: HeaterSnapshotField,
    payload: string,
  ): "invalid" | { field: HeaterSnapshotField } {
    const value = parseFiniteNumber(payload);
    if (value === undefined) return "invalid";
    (this.snapshot as Record<HeaterSnapshotField, unknown>)[field] = value;
    return { field };
  }
}

export function parseFiniteNumber(payload: string): number | undefined {
  if (!payload) return undefined;
  const value = Number(payload);
  return Number.isFinite(value) ? value : undefined;
}

export function parseOnOff(payload: string): boolean | undefined {
  if (payload === "ON") return true;
  if (payload === "OFF") return false;
  return undefined;
}

export function celsiusToFahrenheit(celsius: number): number {
  return Number(((celsius * 9) / 5 + 32).toFixed(2));
}

export function parseEspPresetAsMode(payload: string): HeaterMode | undefined {
  const normalized = payload.trim().toLowerCase();
  if (
    normalized === "eco" ||
    normalized === "eco mode" ||
    normalized.includes("eco")
  ) return "energySaver";
  if (normalized.includes("vacation")) return "vacation";
  if (normalized.includes("off") || normalized.includes("no demand")) return "off";
  if (normalized.includes("high demand") || normalized.includes("hybrid") && normalized.includes("plus")) return "highDemand";
  if (normalized.includes("energy")) return "energySaver";
  if (normalized.includes("electric")) return "electric";
  if (normalized.includes("heat pump")) return "heatPump";
  return undefined;
}

export function parseClimateAction(payload: string): EspClimateAction | undefined {
  const normalized = payload.trim().toLowerCase();
  if (normalized === "idle") return "idle";
  if (normalized === "heating") return "heating";
  if (normalized === "cooling") return "cooling";
  if (normalized === "drying") return "drying";
  if (normalized === "fan") return "fan";
  if (normalized === "preheating") return "preheating";
  return undefined;
}

export function isHeatingElementState(
  payload: string,
): payload is EspHeatingElementState {
  return (
    payload === "Off" ||
    payload === "Upper Element" ||
    payload === "Lower Element" ||
    payload === "Both"
  );
}
