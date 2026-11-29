# ESP32 MQTT Contract

The ESP32 publishes under the `econet-hpwh` topic prefix. The broker availability topic is `econet-hpwh/status`; ESPHome discovery uses the `homeassistant` prefix.

## Telemetry state topics

| MQTT topic                                                  | Payload type           | Database target                                |
| ----------------------------------------------------------- | ---------------------- | ---------------------------------------------- |
| `econet-hpwh/status`                                        | `online` / `offline`   | Device availability                            |
| `econet-hpwh/binary_sensor/microcontroller_connected/state` | `ON` / `OFF`           | Device heartbeat / availability                |
| `econet-hpwh/binary_sensor/compressor/state`                | `ON` / `OFF`           | Thermostat state and state changes             |
| `econet-hpwh/sensor/lower_tank_temperature/state`           | Fahrenheit decimal     | Thermostat latest state and energy snapshot    |
| `econet-hpwh/sensor/upper_tank_temperature/state`           | Fahrenheit decimal     | Thermostat latest state and energy snapshot    |
| `econet-hpwh/sensor/power/state`                            | Watts decimal          | Thermostat current power and energy snapshot   |
| `econet-hpwh/sensor/ac_current_rms/state`                   | Amps decimal           | Thermostat current current and energy snapshot |
| `econet-hpwh/sensor/energy/state`                           | Kilowatt-hours decimal | Energy snapshot                                |
| `econet-hpwh/sensor/hot_water/state`                        | Percentage decimal     | Thermostat hot-water availability              |
| `econet-hpwh/sensor/ambient_temperature/state`              | Fahrenheit decimal     | Device telemetry                               |
| `econet-hpwh/sensor/evaporator_temperature/state`           | Fahrenheit decimal     | Device telemetry                               |
| `econet-hpwh/sensor/suction_temperature/state`              | Fahrenheit decimal     | Device telemetry                               |
| `econet-hpwh/sensor/discharge_temperature/state`            | Fahrenheit decimal     | Device telemetry                               |
| `econet-hpwh/sensor/compressor_runtime/state`               | Runtime decimal        | Device telemetry                               |
| `econet-hpwh/sensor/fan_low_speed_runtime/state`            | Runtime decimal        | Device telemetry                               |
| `econet-hpwh/sensor/fan_high_speed_runtime/state`           | Runtime decimal        | Device telemetry                               |
| `econet-hpwh/sensor/lower_heating_element_runtime/state`    | Runtime decimal        | Device telemetry                               |
| `econet-hpwh/sensor/upper_heating_element_runtime/state`    | Runtime decimal        | Device telemetry                               |
| `econet-hpwh/sensor/heating_element_state/state`            | ESPHome text           | Thermostat heating-element state               |
| `econet-hpwh/sensor/fan_speed/state`                        | ESPHome text           | Device telemetry                               |
| `econet-hpwh/sensor/model_number/state`                     | Text                   | Device telemetry                               |
| `econet-hpwh/sensor/serial_number/state`                    | Text                   | Device telemetry                               |
| `econet-hpwh/sensor/software_version_number/state`          | Text                   | Device telemetry                               |
| `econet-hpwh/sensor/unit_type/state`                        | Text                   | Device telemetry                               |
| `econet-hpwh/sensor/active_alerts/state`                    | Text or count          | Alert summary                                  |
| `econet-hpwh/sensor/alarm_1/state`                          | Text                   | Alert history                                  |
| `econet-hpwh/sensor/alarm_2/state`                          | Text                   | Alert history                                  |
| `econet-hpwh/sensor/alarm_3/state`                          | Text                   | Alert history                                  |
| `econet-hpwh/sensor/alarm_4/state`                          | Text                   | Alert history                                  |
| `econet-hpwh/sensor/alarm_history_1/state`                  | Text                   | Alert history                                  |
| `econet-hpwh/sensor/alarm_history_2/state`                  | Text                   | Alert history                                  |

## Climate state and command topics

| Entity              | State topic                                                         | Command topic                                                        |
| ------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Climate mode        | `econet-hpwh/climate/rheem_warter_heater/mode/state`                | `econet-hpwh/climate/rheem_warter_heater/mode/command`               |
| Climate action      | `econet-hpwh/climate/rheem_warter_heater/action/state`              | None                                                                 |
| Target temperature  | `econet-hpwh/climate/rheem_warter_heater/target_temperature/state`  | `econet-hpwh/climate/rheem_warter_heater/target_temperature/command` |
| Current temperature | `econet-hpwh/climate/rheem_warter_heater/current_temperature/state` | None                                                                 |
| Custom preset       | `econet-hpwh/climate/rheem_warter_heater/preset/state`              | `econet-hpwh/climate/rheem_warter_heater/preset/command`             |
| Vacation mode       | `econet-hpwh/select/vacation/state`                                 | `econet-hpwh/select/vacation/command`                                |

Vacation command values:

- Enter vacation: `Permanent`
- Leave vacation: `Off`

Preset state and preset command values are different for Eco mode:

- State/display preset: `Eco Mode`
- Command preset: `Eco Mode`
- State/mode token: `ECO`

The app stores the normalized mode as `energySaver` and translates it to `ECO` when publishing.

## Confirmed command topics

| Command                 | Topic                                                |
| ----------------------- | ---------------------------------------------------- |
| Beep on alarm           | `econet-hpwh/switch/beep_on_alarm/command`           |
| Screen adjustment lock  | `econet-hpwh/switch/screen_adjustment_lock/command`  |
| Screen Celsius unit     | `econet-hpwh/switch/screen_unit_in___c/command`      |
| Reset microcontroller   | `econet-hpwh/button/resetdev/command`                |
| Alarm reset             | `econet-hpwh/button/alarm_reset/command`             |
| Alarm history reset     | `econet-hpwh/button/alarm_history_reset/command`     |
| Restart ESP             | `econet-hpwh/button/restart_esp/command`             |
| Restart microcontroller | `econet-hpwh/button/restart_microcontroller/command` |

## Contract rules

- `ON`, `OFF`, and numeric payloads should be parsed strictly.
- Temperature payloads marked as Celsius or Fahrenheit must be normalized to Fahrenheit for this application.
- Retained state is for initial UI state, not historical storage.
- A `30` second state update should create one energy snapshot, if the surrounding required values are available.
- Component state transitions should create one `state_changes` row.
- Alert changes should append only when the alert code/message changes or is resolved.
- The gateway must keep an allowlist of command topics and payload formats.
