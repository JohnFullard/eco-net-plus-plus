import {
  createAlertRepository,
  createDatabase,
  createDeviceRepository,
  createEnergyRepository,
  createHouseholdRepository,
  createScheduleRepository,
  createStateChangeRepository,
  createTelemetryRepository,
  createThermostatRepository,
  createVacationRepository,
} from "@rheem/database";
import * as schema from "@rheem/database/schema";
import {
  heaterSnapshotSchema,
  type HeaterSnapshot,
  type MqttMessage,
} from "@rheem/shared";
import mqtt, { type IClientOptions, type IClientPublishOptions } from "mqtt";
import { readFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { HeaterSnapshotAggregator } from "./snapshot.js";

const mqttUrl = process.env.MQTT_BROKER_URL ?? "mqtt://localhost:1883";
const topicPrefix = process.env.MQTT_TOPIC_PREFIX ?? "rheem";
const econetTopicPrefix = process.env.ECONET_TOPIC_PREFIX ?? "econet-hpwh";
const subscribeTopics = process.env.MQTT_SUBSCRIBE_TOPICS?.split(",")
  .map((topic) => topic.trim())
  .filter(Boolean) ?? [`${econetTopicPrefix}/#`];
const gatewayPort = Number(process.env.MQTT_GATEWAY_PORT ?? "3002");
const maxMessages = Number(process.env.MQTT_MAX_MESSAGES ?? "100");

const messages: MqttMessage[] = [];
const snapshotAggregator = new HeaterSnapshotAggregator(econetTopicPrefix);
let mqttConnected = false;
const db = process.env.DATABASE_URL
  ? createDatabase(process.env.DATABASE_URL)
  : undefined;
const repositories = db
  ? {
      household: createHouseholdRepository(db),
      device: createDeviceRepository(db),
      thermostat: createThermostatRepository(db),
      telemetry: createTelemetryRepository(db),
      energy: createEnergyRepository(db),
      stateChanges: createStateChangeRepository(db),
      alerts: createAlertRepository(db),
      vacation: createVacationRepository(db),
      schedule: createScheduleRepository(db),
    }
  : undefined;
let activeScopePromise:
  Promise<{ householdId: number; deviceId: number }> | undefined;
let knownSnapshot: HeaterSnapshot | undefined;
const energySnapshotIntervalMs = Number(
  process.env.ENERGY_SNAPSHOT_INTERVAL_MS ?? "30000",
);

const mqttOptions: IClientOptions = {
  clientId:
    process.env.MQTT_CLIENT_ID ?? `eco-net-plus-plus-gateway-${process.pid}`,
  clean: true,
  reconnectPeriod: 2000,
};

if (process.env.MQTT_USERNAME) mqttOptions.username = process.env.MQTT_USERNAME;
if (process.env.MQTT_PASSWORD) mqttOptions.password = process.env.MQTT_PASSWORD;
if (process.env.MQTT_CA_CERT)
  mqttOptions.ca = readFileSync(process.env.MQTT_CA_CERT);
if (process.env.MQTT_CLIENT_CERT)
  mqttOptions.cert = readFileSync(process.env.MQTT_CLIENT_CERT);
if (process.env.MQTT_CLIENT_KEY)
  mqttOptions.key = readFileSync(process.env.MQTT_CLIENT_KEY);

const mqttClient = mqtt.connect(mqttUrl, mqttOptions);

mqttClient.on("connect", () => {
  mqttConnected = true;
  mqttClient.subscribe(subscribeTopics, { qos: 0 }, (error) => {
    if (error) {
      console.error("MQTT subscription failed:", error);
      return;
    }
    console.log(
      `Connected to ${mqttUrl}; subscribed to ${subscribeTopics.join(", ")}`,
    );
  });
});

mqttClient.on("reconnect", () => {
  mqttConnected = false;
  console.log("Reconnecting to MQTT broker...");
});

mqttClient.on("close", () => {
  mqttConnected = false;
});

mqttClient.on("error", (error) => {
  console.error("MQTT connection error:", error.message);
});

mqttClient.on("message", (topic, payload, packet) => {
  const message: MqttMessage = {
    topic,
    payload: payload.toString(),
    receivedAt: new Date().toISOString(),
    qos: packet.qos,
    retain: packet.retain,
  };
  messages.unshift(message);
  if (messages.length > maxMessages) messages.length = maxMessages;
  const before = snapshotAggregator.getEnvelope().snapshot;
  const result = snapshotAggregator.apply(message);
  if (result.accepted) {
    void persistAcceptedSnapshot(before);
  }
  console.log(`MQTT ${topic}: ${payload.toString()}`);
});

async function getActiveScope() {
  if (!repositories) return undefined;
  if (!activeScopePromise) {
    activeScopePromise = repositories.household.ensureActiveScope();
  }
  return activeScopePromise;
}

async function persistAcceptedSnapshot(before: HeaterSnapshot) {
  if (!repositories) return;

  const scope = await getActiveScope();
  if (!scope) return;
  const envelope = snapshotAggregator.getEnvelope();
  const parsed = heaterSnapshotSchema.safeParse(envelope.snapshot);
  if (!parsed.success) {
    console.error("Snapshot validation failed:", parsed.error.message);
    return;
  }

  const snapshot = parsed.data;
  const previous = knownSnapshot;
  await Promise.all([
    repositories.thermostat
      .upsertLatest(scope.householdId, snapshot)
      .catch((error) =>
        console.error("Failed to upsert thermostat state:", error),
      ),
    repositories.telemetry
      .upsertLatest(scope.householdId, snapshot)
      .catch((error) =>
        console.error("Failed to upsert device telemetry:", error),
      ),
    repositories.alerts
      .sync(scope.householdId, snapshot)
      .catch((error) => console.error("Failed to sync alerts:", error)),
    repositories.vacation
      .syncFromSnapshot(scope.householdId, snapshot)
      .catch((error) => console.error("Failed to sync vacation state:", error)),
    repositories.device
      .updateFromSnapshot(scope.householdId, snapshot)
      .catch((error) => console.error("Failed to update device:", error)),
  ]);

  if (
    previous &&
    before.compressorOn !== undefined &&
    snapshot.compressorOn !== undefined &&
    before.compressorOn !== snapshot.compressorOn
  ) {
    await repositories.stateChanges.record(
      scope.householdId,
      "compressor",
      snapshot.compressorOn,
      snapshot,
    );
  }
  if (
    previous &&
    before.upperElementOn !== undefined &&
    snapshot.upperElementOn !== undefined &&
    before.upperElementOn !== snapshot.upperElementOn
  ) {
    await repositories.stateChanges.record(
      scope.householdId,
      "upper_heating",
      snapshot.upperElementOn,
      snapshot,
    );
  }
  if (
    previous &&
    before.lowerElementOn !== undefined &&
    snapshot.lowerElementOn !== undefined &&
    before.lowerElementOn !== snapshot.lowerElementOn
  ) {
    await repositories.stateChanges.record(
      scope.householdId,
      "lower_heating",
      snapshot.lowerElementOn,
      snapshot,
    );
  }
  knownSnapshot = snapshot;
}

function publishMqtt(topic: string, message: string, qos: 0 | 1 = 1) {
  return new Promise<void>((resolve, reject) => {
    mqttClient.publish(topic, message, { qos }, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function getLocalDateParts(timezone: string, date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekdayName = value("weekday");
  const dayOfWeek = weekdayNames.indexOf(weekdayName ?? "");
  return {
    dateKey: `${value("year")}-${value("month")}-${value("day")}`,
    timeKey: `${value("hour") === "24" ? "00" : value("hour")}:${value("minute")}`,
    dayOfWeek,
  };
}

const presetByMode: Record<string, string> = {
  off: "Off",
  energySaver: "Eco Mode",
  highDemand: "High Demand",
  electric: "Electric",
  heatPump: "Heat Pump",
};

async function applyScheduleState(mode: string, temperatureF: number) {
  if (mode === "vacation") {
    await publishMqtt(
      `${econetTopicPrefix}/select/vacation/command`,
      "Permanent",
    );
    return;
  }

  await publishMqtt(`${econetTopicPrefix}/select/vacation/command`, "Off");
  const preset = presetByMode[mode];
  if (preset) {
    await publishMqtt(
      `${econetTopicPrefix}/climate/rheem_warter_heater/preset/command`,
      preset,
    );
  }
  const temperatureC = ((temperatureF - 32) * 5) / 9;
  await publishMqtt(
    `${econetTopicPrefix}/climate/rheem_warter_heater/target_temperature/command`,
    temperatureC.toFixed(5),
  );
}

async function recordAndExecute(
  householdId: number,
  executionKey: string,
  action: string,
  execute: () => Promise<void>,
) {
  if (!db) return;
  const [record] = await db
    .insert(schema.schedulerExecutions)
    .values({ householdId, executionKey, action })
    .onConflictDoNothing()
    .returning({ id: schema.schedulerExecutions.id });
  if (!record) return;
  await execute();
}

async function runScheduledActions() {
  if (!repositories || !db) return;
  try {
    const scope = await getActiveScope();
    if (!scope) return;

    const timezone = process.env.TIMEZONE ?? "America/Denver";
    const now = new Date();
    const local = getLocalDateParts(timezone, now);

    const vacation = await repositories.vacation.get(scope.householdId);
    const vacationDeparture = vacation?.departureDate
      ? getLocalDateParts(timezone, vacation.departureDate).dateKey
      : undefined;
    const vacationReturn = vacation?.returnDate
      ? getLocalDateParts(timezone, vacation.returnDate).dateKey
      : undefined;

    let vacationIsActive = vacation?.isActive === true;
    if (vacationDeparture && local.dateKey < vacationDeparture) {
      vacationIsActive = false;
    }
    if (vacationReturn && local.dateKey >= vacationReturn) {
      vacationIsActive = false;
    }

    if (vacation?.isActive === true && vacationIsActive) {
      await recordAndExecute(
        scope.householdId,
        `vacation-enter-${local.dateKey}`,
        "vacation_enter",
        () =>
          publishMqtt(
            `${econetTopicPrefix}/select/vacation/command`,
            "Permanent",
          ),
      );
      return;
    }

    if (
      vacation?.isActive === true &&
      !vacationIsActive &&
      vacationReturn &&
      local.dateKey >= vacationReturn
    ) {
      await recordAndExecute(
        scope.householdId,
        `vacation-return-${local.dateKey}`,
        "vacation_return",
        async () => {
          await publishMqtt(
            `${econetTopicPrefix}/select/vacation/command`,
            "Off",
          );
          await repositories.vacation.upsertPlan(scope.householdId, {
            isActive: false,
            vacationMode: "off",
          });
        },
      );
    }

    const slots = await repositories.schedule.list(scope.householdId);
    const activeSlots = slots
      .filter((slot) => slot.isActive)
      .filter((slot) =>
        (slot.recurrenceDays as number[]).includes(local.dayOfWeek),
      )
      .filter((slot) => slot.startTime <= local.timeKey)
      .sort((a, b) => b.startTime.localeCompare(a.startTime));
    const slot = activeSlots[0];
    if (!slot) return;

    await recordAndExecute(
      scope.householdId,
      `schedule-${local.dateKey}-${slot.id}-${slot.startTime}`,
      "schedule_apply",
      () => applyScheduleState(slot.mode, Number(slot.temperatureSetpoint)),
    );
  } catch (error) {
    console.error("Scheduled action failed:", error);
  }
}

void runScheduledActions();
setInterval(() => {
  void runScheduledActions();
}, 60_000);

setInterval(() => {
  if (!repositories) return;
  const envelope = snapshotAggregator.getEnvelope();
  const parsed = heaterSnapshotSchema.safeParse(envelope.snapshot);

  if (!parsed.success || !envelope.energyComplete) return;

  void getActiveScope().then((scope) => {
    if (!scope) return;
    void repositories.energy
      .insertSnapshot(scope.householdId, parsed.data)
      .catch((error) =>
        console.error("Failed to insert energy snapshot:", error),
      );
  });
}, energySnapshotIntervalMs).unref();

const server = createServer(async (request, response) => {
  const url = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`,
  );

  if (request.method === "GET" && url.pathname === "/health") {
    sendJson(response, 200, {
      status: mqttConnected ? "connected" : "disconnected",
      mqttUrl,
      topicPrefix,
      messageCount: messages.length,
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/messages") {
    sendJson(response, 200, { messages });
    return;
  }

  if (request.method === "GET" && url.pathname === "/topics") {
    const topics = new Map<string, MqttMessage>();
    for (const message of messages) {
      if (!topics.has(message.topic)) topics.set(message.topic, message);
    }
    sendJson(response, 200, {
      topics: [...topics.values()].sort((a, b) =>
        a.topic.localeCompare(b.topic),
      ),
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/snapshot") {
    sendJson(response, 200, snapshotAggregator.getEnvelope());
    return;
  }

  if (request.method === "GET" && url.pathname === "/latest/thermostat") {
    if (!repositories) {
      sendJson(response, 503, {
        error: "Database repository is not configured",
      });
      return;
    }
    try {
      const scope = await getActiveScope();
      if (!scope) {
        sendJson(response, 503, { error: "Household scope is not configured" });
        return;
      }
      sendJson(response, 200, {
        thermostat: await repositories.thermostat.getLatest(scope.householdId),
      });
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Database query failed",
      });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/latest/telemetry") {
    if (!repositories) {
      sendJson(response, 503, {
        error: "Database repository is not configured",
      });
      return;
    }
    try {
      const scope = await getActiveScope();
      if (!scope) {
        sendJson(response, 503, { error: "Household scope is not configured" });
        return;
      }
      sendJson(response, 200, {
        telemetry: await repositories.telemetry.getLatest(scope.householdId),
      });
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Database query failed",
      });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/history/energy") {
    if (!repositories) {
      sendJson(response, 503, {
        error: "Database repository is not configured",
      });
      return;
    }
    try {
      const scope = await getActiveScope();
      if (!scope) {
        sendJson(response, 503, { error: "Household scope is not configured" });
        return;
      }
      sendJson(response, 200, {
        snapshots: await repositories.energy.list(
          scope.householdId,
          Number(url.searchParams.get("limit") ?? "100"),
        ),
      });
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Database query failed",
      });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/history/state-changes") {
    if (!repositories) {
      sendJson(response, 503, {
        error: "Database repository is not configured",
      });
      return;
    }
    try {
      const scope = await getActiveScope();
      if (!scope) {
        sendJson(response, 503, { error: "Household scope is not configured" });
        return;
      }
      sendJson(response, 200, {
        stateChanges: await repositories.stateChanges.list(
          scope.householdId,
          Number(url.searchParams.get("limit") ?? "100"),
        ),
      });
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Database query failed",
      });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/alerts") {
    if (!repositories) {
      sendJson(response, 503, {
        error: "Database repository is not configured",
      });
      return;
    }
    try {
      const scope = await getActiveScope();
      if (!scope) {
        sendJson(response, 503, { error: "Household scope is not configured" });
        return;
      }
      sendJson(response, 200, {
        alerts: await repositories.alerts.list(
          scope.householdId,
          Number(url.searchParams.get("limit") ?? "100"),
        ),
      });
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Database query failed",
      });
    }
    return;
  }

  if (
    request.method === "POST" &&
    (url.pathname === "/thermostat/setpoint" ||
      url.pathname === "/thermostat/mode")
  ) {
    let body: string;
    try {
      body = await readRequestBody(request);
    } catch (error) {
      sendJson(response, 400, {
        error: error instanceof Error ? error.message : "Invalid request body",
      });
      return;
    }

    let payload: { temperatureF?: number; mode?: string };
    try {
      payload = JSON.parse(body);
    } catch {
      sendJson(response, 400, { error: "Request body must be valid JSON" });
      return;
    }

    let topic: string;
    let message: string;
    if (url.pathname === "/thermostat/setpoint") {
      if (
        typeof payload.temperatureF !== "number" ||
        !Number.isFinite(payload.temperatureF) ||
        payload.temperatureF < 50 ||
        payload.temperatureF > 140
      ) {
        sendJson(response, 400, {
          error: "temperatureF must be between 50 and 140",
        });
        return;
      }
      const temperatureC = ((payload.temperatureF - 32) * 5) / 9;
      topic = `${econetTopicPrefix}/climate/rheem_warter_heater/target_temperature/command`;
      message = temperatureC.toFixed(5);
    } else {
      const presetByMode: Record<string, string> = {
        off: "Off",
        energySaver: "Eco Mode",
        highDemand: "High Demand",
        electric: "Electric",
        heatPump: "Heat Pump",
      };

      if (payload.mode === "vacation") {
        topic = `${econetTopicPrefix}/select/vacation/command`;
        message = "Permanent";
      } else {
        const preset = payload.mode ? presetByMode[payload.mode] : undefined;
        if (!preset) {
          sendJson(response, 400, { error: "Invalid thermostat mode" });
          return;
        }

        mqttClient.publish(
          `${econetTopicPrefix}/select/vacation/command`,
          "Off",
          { qos: 1 },
          (vacationError) => {
            if (vacationError) {
              sendJson(response, 502, {
                error: "MQTT vacation clear failed",
                detail: vacationError.message,
              });
              return;
            }
            mqttClient.publish(
              `${econetTopicPrefix}/climate/rheem_warter_heater/preset/command`,
              preset,
              { qos: 1 },
              (presetError) => {
                if (presetError) {
                  sendJson(response, 502, {
                    error: "MQTT preset publish failed",
                    detail: presetError.message,
                  });
                  return;
                }
                sendJson(response, 202, {
                  vacationTopic: `${econetTopicPrefix}/select/vacation/command`,
                  vacationMessage: "Off",
                  topic: `${econetTopicPrefix}/climate/rheem_warter_heater/preset/command`,
                  message: preset,
                  published: true,
                });
              },
            );
          },
        );
        return;
      }
    }

    mqttClient.publish(topic, message, { qos: 1 }, (error) => {
      if (error) {
        sendJson(response, 502, {
          error: "MQTT publish failed",
          detail: error.message,
        });
        return;
      }
      sendJson(response, 202, { topic, message, published: true });
    });
    return;
  }

  if (request.method === "POST" && url.pathname === "/publish") {
    let body: string;
    try {
      body = await readRequestBody(request);
    } catch (error) {
      sendJson(response, 400, {
        error: error instanceof Error ? error.message : "Invalid request body",
      });
      return;
    }

    let payload: {
      topic?: string;
      message?: string;
      qos?: number;
      retain?: boolean;
    };
    try {
      payload = JSON.parse(body);
    } catch {
      sendJson(response, 400, { error: "Request body must be valid JSON" });
      return;
    }

    if (!payload.topic || typeof payload.message !== "string") {
      sendJson(response, 400, { error: "topic and message are required" });
      return;
    }

    const topic = payload.topic.startsWith(`${topicPrefix}/`)
      ? payload.topic
      : `${topicPrefix}/${payload.topic}`;
    const publishOptions: IClientPublishOptions = {
      qos: payload.qos === 1 || payload.qos === 2 ? payload.qos : 0,
      retain: payload.retain === true,
    };

    mqttClient.publish(topic, payload.message, publishOptions, (error) => {
      if (error) {
        sendJson(response, 502, {
          error: "MQTT publish failed",
          detail: error.message,
        });
        return;
      }
      sendJson(response, 202, { topic, published: true });
    });
    return;
  }

  sendJson(response, 404, { error: "Not found" });
});

server.listen(gatewayPort, "0.0.0.0", () => {
  console.log(
    `MQTT gateway HTTP API listening on http://0.0.0.0:${gatewayPort}`,
  );
});

async function readRequestBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error("Request body exceeds 64 KB");
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

function sendJson(
  response: ServerResponse,
  status: number,
  body: unknown,
): void {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}
