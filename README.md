# EcoNet++ Rheem Water Heater

A Next.js application to manage a Rheem hybrid heat pump water heater via ESPHome ESP32 controller.

## Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/Overview.png" alt="Overview screen" width="280">
      <br>
      <strong>Overview</strong>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/Thermostat.png" alt="Thermostat controls" width="280">
      <br>
      <strong>Thermostat</strong>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/Schedule.png" alt="Schedule screen" width="280">
      <br>
      <strong>Schedule</strong>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/Vacation.png" alt="Vacation screen" width="280">
      <br>
      <strong>Vacation</strong>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/Energy.png" alt="Energy screen" width="280">
      <br>
      <strong>Energy</strong>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/Diagnostics.png" alt="Diagnostics screen" width="280">
      <br>
      <strong>Diagnostics</strong>
    </td>
  </tr>
</table>

## But like... why?

The EcoNet app was always flakey for us. The water heater would just randomly stop following the schedule
and someone would end up with cold water halfway through a shower. I used the ESPHome integration to
manage the water heater through HomeAssistant for some time with automations for schedules and vacation
but decided to write something purpose built and more user friendly for the whole family.

## Requirements

This app will not do anything without an ESP32 controller connected to the Rheem hybrid heat pump water
heater's RJ11 diagnostics port. It does not leverage the EcoNet API so all communications and control are
all local.

## Setup

- Follow [ESPHome EcoNet](https://github.com/esphome-econet/esphome-econet) to set up the ESP32 and get it
  talking to the water heater.
- If needed, install the [ESPHome Desktop App](https://esphome.io/install/). Alternatively, add the [ESPHome App to HomeAssistant](https://www.home-assistant.io/integrations/esphome/)
- Enable MQTT on the ESP32. The MQTT broker is the host on your LAN where you will be running this app. One of the services in the docker-compose is the Mosquitto Broker.
  - If you already run an MQTT broker on your network, just point the configuration to that and remove the one from the docker compose.

## Features

- **Scheduling**: Flexible daily schedules. Group into Weekday vs Weekend or control each day separately. Add as many time slots per day as you want.
- **Vacation Mode**: Departure/return date scheduling
- **Dashboard**: Real-time water heater status shows mode, setpoint, and what is actually running (heat pump and/or upper or lower heating element)
- **Energy Monitoring**: Historical power consumption shows daily/weekly/monthly usage on heat pump, heating elements, or both plus upper and lower tank temperatures
- **Diagnostics**: Device info, thermistor data, alert history

## Usage

Navigate to the web app and follow your OS/browser's steps to install app. Allow notification permissions even though those aren't implemented yet.

#### Overview Page

- Click the current temperature setting to bring up the thermostat controls
- Displays upper and lower tank temperatures plus current % hot water available
- Fan spins when heat pump is running and the heating elements will light up to indicate running

#### Schedule

- The default schedule is M-F plus Sat/Sun
- Click the split button on either group to split it into individal days
- Add and remove time slots as needed to define the schedule
- Schedule can also be turned off entirely in which case the water heater will run in manual mode and stay in whatever its current setting is

#### Vacation

- Toggle vacation on to start
- Pick now or a future date to start vacation mode on the water heater
- Optionally choose an end date. If chosen, the schedule will take back over at the first time slot it hits on the end date.

#### Energy

- The daily graph displays lines for upper and lower tank temperatures and cumulative daily energy consumption
- The background shading of the graph shows time windows of different operating states. These are not the configured modes,
  these represent what was actually running (heat pump, heating element, or high demand which is both simultaneously).
- Hover over the graph to see exact values
- Week and Month views use stacked bar graphs to show the daily energy consumption by component

#### Diagnostics

- Device info exposed through the ESP32 is displayed at the top
- Temperatures from the heat pump thermistors are displayed in the middle
- We have seen a couple of issues related to suction temperature
  - One is during extremely cold weather like 5°F and below, the suction temperature
    will sometimes go too low and the heat pump cannot function properly then
  - The suction thermistor also failed after a few years and always showed temperatures between 130-145°F which is way outside
    its operating range.
- Note that discharge temp is also coolant, not water. Don't be alarmed if you think there is 250° water leaving your water heater.
- The last section on diagnostics is the total lifetime run times of different components

## Structure

- `eco-net-plus-plus-app/` - Next.js web application
- `mqtt-gateway/` - Standalone Node.js MQTT gateway updates tables based on state topics and updates water heater using command topics
- `packages/database/` - Shared Drizzle schema, migrations, and database connection
- `packages/shared/` - Shared TypeScript types
- `mosquitto/` - Local Mosquitto broker configuration and runtime data

## Tech Stack

- **Frontend**: Next.js 16 + React 19 + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes + TypeScript
- **MQTT**: Eclipse Mosquitto + MQTT.js gateway
- **Database**: PostgreSQL 18 + Drizzle ORM

## Development Setup

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Start PostgreSQL:

```bash
npm install
npm run infra:up
```

3. Run database migrations:

```bash
npm run db:push
```

4. Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

The MQTT gateway HTTP API will be available at `http://localhost:3002`:

- `GET /health` - Broker connection status
- `GET /messages` - Most recent MQTT messages
- `POST /publish` - Publish an MQTT message

Example publish request:

```bash
curl -X POST http://localhost:3002/publish \
  -H 'Content-Type: application/json' \
  -d '{"topic":"commands/setpoint","message":"120","qos":1}'
```

### Database Commands

- `npm run db:migrate` - Generate migrations from schema changes
- `npm run db:push` - Apply pending migrations to the database
- `npm run db:studio` - Open Drizzle Studio for database inspection

### Environment Variables

Configuration is managed through `.env`. See `.env.example` for the template. Many values from the example file could be used as is.

## Database Schema

The app uses a household-based architecture supporting multi-user scenarios:

- **households**: Groups multiple users together
- **users**: User accounts with roles (admin/member)
- **devices**: ESP32 water heater (this could be used to support multiple devices eventually)
- **schedule_slots**: Configurable daily temperature/mode schedules
- **vacation_schedule**: Vacation mode with optional return date
- **thermostat_state**: Current real-time state
- **energy_snapshots**: 30 second interval power/state data
- **state_changes**: Event log of component toggles (heating elements, compressor)
- **device_telemetry**: Latest diagnostic readings
- **alerts**: Historical alert log

## Remote Access

I run this locally in docker but access it from anywhere using a Cloudflare tunnel. The cloudflared service is commented out
in docker-compose.yml but uncomment that if you want to use the same approach. Make sure to set the TUNNEL_TOKEN if you run it.

## TODO

- Alerts in Diagnostics and notifications
- Desktop layout
