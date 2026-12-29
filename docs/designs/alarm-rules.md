# Alarm rules

- **Author:** graale-ws
- **Status:** Approved
- **Date:** 2026-12-27

---

## Overview

Mesh Things watches the readings of Meshtastic devices and emails the owner of a mesh when something is wrong. This design replaces the way those checks are configured. Each check becomes a row of its own, an **alarm rule**, and the web dialog creates and edits one rule at a time.

Two repositories change: the backend `meshtastic-things` (Django, Kafka consumers, InfluxDB) and the web app `meshtastic-things-apps`.

### Terms

| Term                               | Meaning                                                                                                                                                                                              |
| :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Device                             | A registered Meshtastic node. It has a uuid (`device_uuid`) in the API and a node number (`device_id`) in Kafka and InfluxDB                                                                         |
| Channel                            | One measured value of one device, such as `environment_metrics.temperature`                                                                                                                          |
| Allowed, rejected                  | Whether the owner accepts a device's data. Two registrations may share a mesh and node number while only one is allowed                                                                              |
| Reading interval, publish interval | How often a device measures, and how often it sends. Settings of the device, both optional                                                                                                           |
| Detector                           | One kind of check. See the next table                                                                                                                                                                |
| Alarm                              | One event, raised when a rule's condition holds, stored for 30 days and emailed                                                                                                                      |
| Email window                       | The first alarm on a device is emailed and opens a window (the owner's `alarm_email_cooldown_seconds`, one hour by default, 30 days at most). Later alarms wait for one summary email when it closes |

| Detector       | Watches        | Fires when                                                                                       |
| :------------- | :------------- | :----------------------------------------------------------------------------------------------- |
| `range`        | A channel      | Three readings in a row are past a limit, or two when the reading interval is 30 minutes or more |
| `flat_value`   | A channel      | The value has not changed for a set time, over at least three readings                           |
| `completeness` | A channel      | Under a fixed share of the readings expected in 24 hours arrived, or a gap is long               |
| `absence`      | A whole device | The device has sent nothing for a set time                                                       |

While a `range` or `flat_value` condition holds, it alarms again every hour, marked as a repeat.

## The Problem

Alarm settings are columns on other tables: `measurements.enabled_detectors`, `measurements.valid_min`, `measurements.valid_max` and `devices.absence_detection_enabled`. A null in `enabled_detectors` inherits a default from the shared catalogue. As a result:

- A channel has one range. "Warn at 30 °C, critical at 40 °C" cannot be stored.
- The minimum and maximum have to be set together, although most people need one limit.
- Durations are server settings: 12 hours for a flat value, three publish intervals for silence.
- Switching a check off is the only way to pause it, and an alarm has no name or severity.
- The dialog shows a list of detector switches because that is what the table holds.

## Goals

- A channel or a device holds several rules, each with its own limits, duration, severity, name and on/off state.
- A range rule accepts a minimum, a maximum or both.
- Pausing a rule keeps its settings.
- Each alarm says which rule raised it and with which severity.
- Every alarm that can fire today still fires after the upgrade, with the same limits and durations. The exceptions are listed under _Migration of existing data_.
- The dialog creates one alarm from four answers: which device, what to watch, when to alert, how serious.

## Non-Goals

- One action that creates rules on several devices, or a rule for a whole mesh.
- Choosing per rule whether it sends an email.
- An "alarm resolved" state for range and flat-value alarms.
- Compatibility with the replaced API fields. The backend's agent file forbids it.

## Open Questions

- **Catalogue default**: this design retires the catalogue's default detectors (see _Retired: the catalogue default_). New devices, and new channels on existing devices, then start without alarms. The product owner confirms this at the approval gate. If refused, Alternative D applies.

## Critical User Journeys (CUJs)

### CUJ 1: Two severities on one channel

- **Given**: a device that reports a temperature every 5 minutes, and no rules.
- **When**: the owner creates a warning at a maximum of 30 °C and a critical alarm at a maximum of 40 °C, and three readings in a row reach 45 °C.
- **Then**: two alarms are stored. The critical one is emailed at once and the warning waits for the summary.

### CUJ 2: Pause and resume

- **Given**: an active rule named "Fridge too warm" with a maximum of 8 °C.
- **When**: the owner chooses **Pause** in its row, defrosts the fridge, and chooses **Resume**.
- **Then**: nothing fires while it is paused, and it returns with the same name and limit.

### CUJ 3: Silence with a chosen length

- **Given**: a device that publishes every 10 minutes.
- **When**: the owner picks the whole device in the dialog, which suggests 30 minutes, and changes it to 2 hours.
- **Then**: the device alarms once after 2 hours without telemetry, and the existing "publishing again" email follows when it returns.

### CUJ 4: Upgrade

- **Given**: a channel with the range detector on and limits 0 to 35, and a device with absence detection on.
- **When**: the new version is deployed.
- **Then**: the console lists both as active warnings with the same limits, and a device whose silence was already alarmed is not emailed about again.

## Technical Plan (Architecture)

```mermaid
flowchart LR
  Web[Web dialog] --> API[Registry API]
  API --> PG[(alarm_rules)]
  API --> Config[Kafka mesh.quality_config.v1]
  Config --> Stream[Stream checks: range, flat value]
  PG --> Absence[Absence job, every minute]
  API --> Worker[Quality worker: completeness]
  Stream --> Alarms[Kafka mesh.telemetry.alarms.v1]
  Absence --> Alarms
  Worker --> Alarms
  Alarms --> Influx[(InfluxDB alarms)]
  Alarms --> Email[Email consumer]
  PG --> Email
```

The components and topics exist today. What changes is the unit they work with: a rule instead of "this detector on this channel".

### The `alarm_rules` table

| Column                     | Type                                               | Meaning                                            |
| :------------------------- | :------------------------------------------------- | :------------------------------------------------- |
| `id`                       | uuid, primary key                                  |                                                    |
| `device_id`                | uuid, foreign key to `devices`, cascade            |                                                    |
| `measurement_id`           | uuid, null, foreign key to `measurements`, cascade | The channel. Null for the whole device             |
| `detector`                 | varchar(32)                                        | `range`, `flat_value`, `completeness` or `absence` |
| `name`                     | varchar(80), empty by default                      | The owner's own name for it                        |
| `severity`                 | varchar(16), `warning` by default                  | `warning` or `critical`                            |
| `is_enabled`               | boolean, true by default                           | False while paused                                 |
| `valid_min`, `valid_max`   | double, null                                       | `range` only, at least one                         |
| `duration_seconds`         | integer, null                                      | `flat_value` and `absence` only, required there    |
| `created_at`, `updated_at` | timestamptz                                        |                                                    |

Database constraints:

- `measurement_id` is null exactly when `detector` is `absence`.
- `range` has at least one limit, and any other detector has none.
- `duration_seconds` is set for `flat_value` and `absence`, and null for the others.
- One `completeness` rule per measurement (partial unique index). It has no settings, so a second one would only repeat the alarm.

The duration is always stored, never inherited from a server setting, so a row says on its own when it fires. The table is named `alarm_rules` because the readings API already calls the events "alarms".

### What severity changes

|               | Warning                                        | Critical                                    |
| :------------ | :--------------------------------------------- | :------------------------------------------ |
| Email         | Waits for the summary while the window is open | Sent at once, even while the window is open |
| Email subject | As today                                       | Starts with "Critical: "                    |
| Console       | Orange                                         | Red                                         |

Absence alarms are emailed at once whatever their severity, as today.

### API

All routes need a signed-in owner, like the route they replace.

| Route                                                 | Who                           | What                                                                                                                             |
| :---------------------------------------------------- | :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| `GET /meshes/{mesh_id}/alarm-rules`                   | Anyone who can see the mesh   | Every rule on its devices. Rules of rejected devices only for those who can edit the mesh                                        |
| `GET /devices/{device_uuid}/alarm-rules`              | Anyone who can see the device | The device's rules                                                                                                               |
| `POST /devices/{device_uuid}/alarm-rules`             | Mesh owner                    | Create one                                                                                                                       |
| `PUT /devices/{device_uuid}/alarm-rules/{rule_id}`    | Mesh owner                    | Change it. Omitted fields keep their value and null clears one, as in the API's other `PUT`s. Pausing is `{"is_enabled": false}` |
| `DELETE /devices/{device_uuid}/alarm-rules/{rule_id}` | Mesh owner                    | Remove it                                                                                                                        |

```json
{
  "id": "…",
  "device_uuid": "…",
  "channel": "environment_metrics.temperature",
  "measurement_type": {
    "channel": "environment_metrics.temperature",
    "display_name": "Temperature",
    "native_unit": "°C"
  },
  "detector": "range",
  "name": "Fridge too warm",
  "severity": "critical",
  "is_enabled": true,
  "valid_min": null,
  "valid_max": 8.0,
  "duration_seconds": null,
  "created_at": "…",
  "updated_at": "…"
}
```

`measurement_type` is the existing nested catalogue object, shortened here. `channel` and `measurement_type` are null for `absence`. `POST` takes `channel`, `detector`, `name`, `severity`, `is_enabled`, `valid_min`, `valid_max` and `duration_seconds`. `PUT` ignores `channel` and `detector`: a rule that watches something else is another rule.

Validation answers 400:

| Check                                                                                                                              | Reported on        |
| :--------------------------------------------------------------------------------------------------------------------------------- | :----------------- |
| `channel` is one the device has reported. For `absence` it is null or missing                                                      | `channel`          |
| A setting the detector does not use is null or missing                                                                             | That setting       |
| Limits are finite numbers                                                                                                          | That limit         |
| `valid_min` is below `valid_max` when both are set                                                                                 | `valid_max`        |
| `range` has a limit                                                                                                                | `non_field_errors` |
| `duration_seconds` is between 60 and 2,592,000 (30 days)                                                                           | `duration_seconds` |
| `name` has no control characters. It goes into an email subject                                                                    | `name`             |
| At most 10 rules per channel, and 10 on the device as a whole, paused ones included. The stream checks every rule on every reading | `non_field_errors` |
| One `completeness` rule per channel                                                                                                | `non_field_errors` |

A `PUT` checks limits and duration only when it sends one of them, so a migrated rule with odd limits can always be paused or renamed.

Removed: `GET /meshes/{id}/detectors`, `PUT /devices/{uuid}/measurements/{id}`, `PUT /telemetry-variants/{id}/measurements/{id}`, and the fields `enabled_detectors`, `effective_detectors`, `valid_min`, `valid_max` (measurements), `absence_detection_enabled` (devices) and `default_enabled_detectors` (catalogue). Both removed `PUT`s only existed to set those fields. `GET /detectors` stays, and its `requires` lists device settings only.

### Kafka configuration

`mesh.quality_config.v1` is compacted: Kafka keeps the last record of each key. The key `<mesh_id>:<device_id>:<channel>` stays, and its record becomes the list of that channel's active stream rules:

```json
{
  "kind": "alarm_rules",
  "key": "…",
  "mesh_id": "…",
  "device_id": 7,
  "channel": "environment_metrics.temperature",
  "rules": [
    {
      "id": "…",
      "detector": "range",
      "severity": "critical",
      "valid_min": null,
      "valid_max": 40.0,
      "duration_seconds": null
    }
  ],
  "op": "upsert",
  "updated_at": "…"
}
```

One definition covers every case: _the record of a key holds the enabled `range` and `flat_value` rules that the allowed registration of that mesh and node number has on that channel, critical ones first; without any, it is a delete_. One function computes and publishes it, and runs whenever the answer can change:

- A `range` or `flat_value` rule is created, changed or deleted.
- A device becomes allowed, stops being allowed, or is deleted.
- A derived channel is removed.

Because it looks up the allowed registration itself, removing a rejected one cannot erase the rules of its allowed twin.

Writes lock the device row, save, and publish inside the transaction, so two saves publish in the order they were made. A failed publish answers 502 and undoes the change, as postprocessing already does. Otherwise the console would show an active alarm that nothing checks. `absence` and `completeness` rules do not use Kafka and do not depend on it.

When a device or a derived channel changes, its rules are published after the change is saved, and a failure is only logged, as today. Undoing the change at that point would leave the decoder and the sinks out of step with the registry. The start-up republish repairs a device that is no longer allowed, and the email consumer sends nothing for a rule that no longer exists or belongs to a device that is not allowed.

### Checks

**Stream (`pattern_detection.py`).** The state kept in Redis per channel replaces `range_streak`, `last_raised` and `conditions` with one entry per rule: how many readings in a row were past its limits, when it last alarmed, and whether its condition is a repeat. How long the value has been flat stays shared, since it describes the readings and not a rule. A rule whose limits or duration changed gets a new entry: it alarms again after the usual number of readings, without waiting for the hourly repeat.

**Absence (`absence.py`).** The job reads enabled `absence` rules instead of devices, remembers the last alarm per rule, and uses `duration_seconds` as the limit. Two details change because a limit can now last days:

- After a restart the job waits one limit before judging, so delayed telemetry can arrive. That wait is now at most one hour or one publish interval, whichever is longer. Otherwise each deploy would postpone a two-day limit by two days.
- A new silence soon after an alarm is held until three limits have passed since it. That hold is now at most 24 hours.

**Completeness (`quality_worker/tasks.py`).** The worker asks for the device's rules once per run, and alarms on channels with an enabled `completeness` rule. On a channel whose rule is paused it still marks gaps as seen, so resuming does not report them. The share of the last 24 hours can still count time during which the rule was paused. Time an absence alarm already covered is left out, measured with the shortest enabled `absence` rule and at least three reading intervals.

### Alarm events, history and email

Every event gains `rule_id` and `severity`. The name stays in PostgreSQL: the console and the emails look it up by `rule_id`. Alarms are readable by visitors of a public mesh and forwarded to outside MQTT servers, and a name is the owner's own text.

InfluxDB stores `rule_id` as a tag and `severity` as a field. The tag is necessary: two rules of the same detector that fire on the same reading share their time and every other tag, and InfluxDB would keep only the last one written. Both alarm lists return the two fields, null for alarms stored before this change. `rule_id` joins the sort order, which has to be total for the page cursor to work. Daily counts keep their keys, so two rules that fire on one condition count as two alarms.

Email changes:

- The consumer reads the rule of each alarm. If the rule was deleted or paused meanwhile, it sends nothing.
- Held alarms, reminders and the 24-hour limit on absence emails are tracked per rule.
- A `critical` alarm that starts a condition is emailed at once, once per rule and window. Later ones in that window wait for the summary. Repeats follow today's reminder rules.
- If an email that should go at once fails, the summary is retried after a minute instead of at the end of the window.
- Each recipient gets at most 20 alarm emails in any 24 hours, critical ones included, and only critical ones after 15. Over the limit, alarms wait for the summary.

### Web

The dialog creates or edits one rule. Device and channel come first, and the rest depends on them:

```text
New alarm
  Device          [ Cellar sensor            v ]
  What to watch   [ Temperature              v ]   (channels, then "The whole device")
  Alert when      [ It goes past a limit     v ]   (channels only)
      Above [ 40 ] °C      Below [      ] °C       Fill in one or both.
  Severity        [ Warning                  v ]
  Name (optional) [ Fridge too warm            ]
                              [Cancel] [Create alarm]
```

| Alert when                            | Fields                                                                                                       | Starts at                                                                    |
| :------------------------------------ | :----------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| It goes past a limit                  | Above, Below                                                                                                 | Empty                                                                        |
| It stays at the same value            | A number and a unit: minutes, hours or days                                                                  | 12 hours                                                                     |
| Readings are missing                  | None. Without a reading interval, a note says the alarm cannot run until one is set in the device's settings |                                                                              |
| The device goes silent (whole device) | A number and a unit                                                                                          | Three publish intervals and at least a minute, or 1 hour without an interval |

When editing, device, channel and _Alert when_ are shown as text. A duration opens in the largest unit that divides it exactly, and is sent only if it was changed. When the silence is shorter than the publish interval, a warning under the field says the alarm would fire between two normal messages. The device settings show the same warning when the publish interval is raised above the duration of an active silence alarm.

**Configured tab.** One row per rule: Device, Channel, Name (or a dash), Condition, Severity, State (Active or Paused) and a menu with Edit, Pause or Resume, and Delete, which asks for confirmation. A failed action shows its error above the table. The detector filter stays and a severity filter joins it. Conditions read "Above 40 °C", "Below 5 °C", "Outside 5 to 30 °C", "Same value for 12 h", "Silent for 2 h" and "Readings missing".

**History tab.** Name and Severity columns join the table. The severity chip carries the colour and the detector chip becomes neutral. Alarms without a severity, or whose rule is gone, show a dash.

**Device pages.** A channel's bell opens the dialog for a new alarm on that channel. When the channel already has alarms, the dialog says how many and links to the Configured tab filtered to them. The absence switch leaves the device settings. The status tab lists the device's silence alarms by condition, with "(paused)" after a paused one, or "Off".

**Limits on charts.** Charts, the "Valid range" column and the out-of-range status use the tightest limits among a channel's active range rules: the highest minimum and the lowest maximum. A value past those lines is one that some rule alerts on.

### Migration of existing data

One migration creates the table and one copies the settings. For each measurement, the detectors in force are its own list, or the catalogue default when that is null.

| Today                        | Becomes                                                                                                                        |
| :--------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| `range` on, any limit set    | Active range rule                                                                                                              |
| Limits set, `range` off      | Paused range rule with those limits. Charts stop drawing them                                                                  |
| `range` on, no limits        | Nothing. It never fired                                                                                                        |
| `flat_value` on              | Active rule, `PATTERN_DETECTION__FLAT_VALUE_HOURS` (12) in seconds                                                             |
| `completeness` on            | Active rule                                                                                                                    |
| Absence on, with an interval | Active rule, `ABSENCE_DETECTION__MISSED_INTERVALS` (3) times the interval. It no longer follows the interval when that changes |
| Absence on, no interval      | Nothing. It never fired                                                                                                        |

All of them are warnings without a name. Durations are kept between 60 seconds and 30 days, and limits that are not finite numbers count as not set. Limits in the wrong order are copied as they are. The migration logs how many settings it skipped or adjusted.

The old columns stay in the database, unused, for one release. This lets the containers of the previous version keep working while the new API migrates, and lets a failed deploy go back to them. A follow-up release drops the columns.

### Retired: the catalogue default

`default_enabled_detectors` switches detectors on for every device that reports a channel, unless the device says otherwise. With rules as rows it would need a second, invisible source of rules that cannot be paused, named or given a severity. The migration turns every inherited detector into a row, so channels already seen keep their alarms.

## Alternatives Considered

### Alternative A: a JSON list of rules on `measurements`

- **Pros**: no table, and one row still holds a channel's whole configuration.
- **Cons**: the database cannot check the settings, two saves at once overwrite each other, and rules for the whole device need a second list on `devices`.
- **Reason for Rejection**: it repeats today's problem, settings hidden in another table's column.

### Alternative B: a JSON `settings` column on `alarm_rules`

- **Pros**: a new detector needs no migration.
- **Cons**: limits and durations lose their types, constraints and API documentation.
- **Reason for Rejection**: there are four detectors and three settings. Three nullable columns are simpler.

### Alternative C: one rule with a warning limit and a critical limit

- **Pros**: one row for "30 and 40".
- **Cons**: each detector needs two copies of its settings, and the two levels cannot be paused or named apart.
- **Reason for Rejection**: it answers one use case, and separate rules answer it too.

### Alternative D: keep the catalogue default by creating rows when a channel is first seen

- **Pros**: keeps the feature.
- **Cons**: the consumer that discovers channels would create alarms that the owner did not ask for.
- **Reason for Rejection**: alarms are opt-in. It can be added later without changing the table.

### Alternative E: drop the old columns in the same release

- **Pros**: one release, no unused columns.
- **Cons**: the consumers of the previous version run until the new API is healthy. They would fail on the missing columns, and the messages they skip meanwhile (alarm emails, new devices, new channels) would be lost. The staging script also returns to the previous images by itself without undoing migrations.
- **Reason for Rejection**: it risks data to save one small follow-up.

---

## Non-Functional Requirements

### Security

- Writes require ownership of the mesh. A rule is looked up through its device, so a rule id of another device answers 404.
- Names are plain text, shown to owners who can see the mesh, like device labels. They never reach InfluxDB, Kafka or an MQTT server. Emails and the web app escape them.
- The read-only database role gets no access to `alarm_rules`.

### Risks and mitigations

| Risk                                                                                                                        | Mitigation                                                                                                                                                            |
| :-------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The stream has no rules until the API republishes them at start, which stops after 60 seconds and only logs a failure       | Channels with rules go first. A release step runs `publish_quality_config` without `--best-effort`, and it has to succeed                                             |
| Between the backend and the web release, the old Configured tab gets 404 and the old alarm forms do not save                | Release the web app right after. Alarms keep firing meanwhile                                                                                                         |
| The quality worker has its own image, which the staging script does not update. An old worker raises no completeness alarms | A release step rebuilds it on installations that run the `quality` or `full` profile                                                                                  |
| The previous version has to come back                                                                                       | It runs on the new database, with the settings from before the release, and its Redis keys do not collide with the new ones. The full procedure is under _Going back_ |
| A superuser deletes a catalogue channel whose rules are active                                                              | The stream keeps its record until the channel is seen again. The email consumer finds no rule and sends nothing                                                       |
| Someone who can send readings into a mesh triggers many critical alarms                                                     | One email per rule and window, 10 rules per channel, 20 emails per day and recipient                                                                                  |

### One-time effects of the upgrade

- The stream starts with empty state. A `range` or `flat_value` condition that holds during the deploy alarms once more, and a flat value counts its duration from zero.
- Alarms held for a summary at that moment stay in the history and are not emailed.
- The last absence alarm of each device is carried over to its rule, so known silences stay quiet and new ones still alarm.

---

### Additional Resources

- `meshtastic-things/AGENTS.md`, `meshtastic-things-apps/AGENTS.md`
- Web pull request #230 (alarms page), which this work builds on

### Future Improvements

- **Rules on several devices at once**: the same `POST`, repeated by the web app.
- **Per-rule email choice**: one more column.

---

## Detailed Implementation Plan

Two pull requests. Backend code is read from `origin/develop`, because the local checkout may be behind.

1.  **Backend**: sections 1 to 11, verified together, since the registry and the pipeline share the detector module.
2.  **Web**: sections 12 to 16, once web #230 is merged.

### Target Files to Create/Modify

Paths in sections 1 to 11 are in `meshtastic-things`, branch `feat/alarm-rules` from `origin/develop`. `R/` stands for `server/api/registry/`.

#### 1. `server/mesh_things/src/mesh_things/detectors.py` (Modify)

- Add `WARNING = "warning"`, `CRITICAL = "critical"`, `SEVERITIES = (CRITICAL, WARNING)` and `STREAM_DETECTORS = (FLAT_VALUE, RANGE)`.
- `DETECTOR_SPECS`: `requires` is `("reading_interval_seconds",)` for `completeness` and `()` for the rest. Update the descriptions of `range` ("past the rule's limits") and `absence` ("for the rule's duration").
- `DETECTOR_CHOICES` lists all four. Delete `enabled_detectors_for` and `DEVICE_DETECTORS`.
- `flat_value_triggered(state, seconds)` takes seconds instead of hours.

#### 2. `R/models.py`, `R/migrations/0024_alarm_rules.py`, `R/migrations/0025_copy_alarm_rules.py` (Modify, Create, Create)

- Model `AlarmRule` with the columns and constraints above, `related_name="alarm_rules"` on both foreign keys, `ordering = ["created_at"]`, and a property `channel` that returns the measurement's channel or None.
- `0024` also adds a second foreign key on both columns with `ON DELETE CASCADE`, through `RunSQL`. Django cascades in Python, so a previous version that does not know the table could otherwise not delete a device with rules.
- `0025`: `RunPython(copy, RunPython.noop)` with `bulk_create` and `iterator()`. Absence uses `publish_interval_seconds` or else `reading_interval_seconds`. Durations are `min(2_592_000, max(60, int(value)))`.
- The five old fields stay on the models under one comment: "Unused since alarm rules. Kept one release so the previous version can run; drop them in the next." No code reads them. Open the follow-up issue with the pull request.

#### 3. `R/serializers.py`, `R/views.py`, `R/urls.py`, `R/admin.py`, `server/api/api_project/settings/base.py` (Modify)

- `AlarmRuleSerializer`, `AlarmRuleCreateSerializer` and `AlarmRuleUpdateSerializer`. The two write serializers share one `validate` for the table in _API_. A private `RULE_SETTINGS` maps each detector to its settings.
- `MeshAlarmRulesView`, `DeviceAlarmRulesView` and `DeviceAlarmRuleDetailView`, all `IsVerifiedOwner`, with `_require_mesh_visible` for reads and `_require_mesh_ownership` for writes. A rejected device answers as in `DeviceDetailView.get`.
- Writes run in `transaction.atomic()` with `Device.objects.select_for_update().get(pk=device.pk)`. The limit of 10 is checked inside. For stream detectors they end with `_publish_alarm_rules(device.mesh_id, device.device_id, [channel])`, which calls the publisher of section 4 and turns a failure into `BadGateway`.
- Device `PUT`: when `is_allowed` changes in either direction, publish every channel with rules on any registration of that mesh and node number. Device `DELETE`: collect the channels with rules, delete, then publish them. Both after the change is saved, best effort.
- `_clear_alarm_config` is replaced by the same best-effort publish for the removed channels, after its two callers' transactions.
- Remove `MeshDetectorsView`, `DeviceMeasurementDetailView.put`, `TelemetryVariantMeasurementDetailView.put`, their serializers and routes, `_publish_measurement_alarms`, `catalog_defaults_for`, `catalog_default_for`, `_detector_field`, `_validate_detectors`, `_validate_range_pair`, and the removed fields from every serializer.
- Admin and `settings/base.py`: remove the old fields and the catalogue default from the schema comment.

#### 4. `R/kafka_publisher.py`, `R/management/commands/publish_quality_config.py` (Modify)

- `publish_alarm_rules(mesh_id, device_id, channel, rules)` replaces `publish_measurement_alarms`. A helper `active_stream_rules(mesh_id, device_id, channel)` in `R/kafka_publisher.py` finds the allowed registration's rules, sorted by severity and then `created_at`.
- `publish_variant_measurement_config` and `publish_device_intervals` lose the removed fields.
- `publish_all` order: channels with rules, devices, variants, channels without rules.

#### 5. `server/pipeline/pattern_detection.py`, `server/pipeline/pattern_detection_consumer.py` (Modify)

- `new_state()` has `"rules": {}` instead of `range_streak`, `last_raised` and `conditions`. `observe` reads `config.get("rules", [])` and rebuilds the entries with the current rules only.
- An entry is `{"streak", "last_raised", "condition", "settings"}` with `settings = [valid_min, valid_max, duration_seconds]`. Different settings start a new entry. `_raise(entry, rule, holds, reading_time, obs, message)` adds `rule_id` and `severity` to the event.
- Range message: "3 readings in a row above 30, latest 31.2", "below 5" or, with both limits, "outside 5 to 30".
- Remove `FLAT_VALUE_HOURS`. `STATE_KEY = "patterns:rules:state"` and `RELEASE_KEY = "patterns:rules:release"`.

#### 6. `R/absence.py`, `R/management/commands/run_absence_detection.py` (Modify)

- `Watched` gains `rule_id`, `severity` and `limit_seconds`. `interval_seconds` becomes optional. `key` stays the device's, and memory is keyed by `rule_id`.
- `due_alarms`: wait `min(limit, max(3600, interval or 0))`, hold `min(limit * REPEAT_FACTOR, 86400)`. Remove `silence_ms`, `MISSED_INTERVALS` and `MIN_SILENCE_SECONDS`.
- Message: "No telemetry received for {n}s (limit {limit}s)." and the existing note.
- `watched_devices()` becomes `watched_rules()`: enabled `absence` rules of allowed devices.
- `MEMORY_KEY = "registry:absence-rules"`, `SEEDED_KEY = "registry:absence-rules:seeded"`. On the first run, if the old key `registry:absence:seeded` exists, each device's entry in the old hash `registry:absence` (which may be missing, meaning empty) is copied to its rules. Otherwise current silences are marked as known, as today. The copy goes with the old columns in the follow-up.

#### 7. `server/quality_worker/tasks.py`, `server/quality_worker/registry_client.py`, `server/quality_worker/alarms.py` (Modify)

- `RegistryClient.device_alarm_rules(device_uuid)` returns `self._api.devices.alarm_rules_list(device_uuid)`.
- `check_completeness` maps each channel to its `completeness` rule. Without one it only writes the metric. With a paused one it also marks gaps as seen. `_absence_limit(rules)` returns the smallest `duration_seconds` of the enabled `absence` rules or None, and each channel uses `max(limit, 3 * interval)`. Remove the `ABSENCE_*` constants.
- `build_alarm(mesh_id, device_id, channel, rule, message, value=None, source=SOURCE_BATCH)` takes detector, id and severity from the rule.

#### 8. `R/management/commands/consume_quality_alarms.py`, `R/templates/registry/emails/quality_alarm.html`, `quality_alarm.txt`, `quality_alarm_summary.html`, `quality_alarm_summary.txt` (Modify)

- `_handle` skips an event without `rule_id`, like other unroutable alarms, and one whose rule is missing, not enabled, or on a device that is not allowed.
- `rule_id` is the held field, and replaces detector and channel in the condition key and in the absence key (`<prefix><window>|<rule_id>`). A held entry stores `detector`, `channel` and `severity`. The summary reads them from the entry and passes `rule_id` to `_remember`. `HELD_KEY_PREFIX = "registry:alarm-rule-held:"`.
- `CRITICAL_EMAILED_KEY_PREFIX = "registry:alarm-critical-emailed:"`: one Redis set of rule ids per window, written after an immediate critical email when `cooldown_seconds > 0`, with that expiry, and deleted in `_flush_window` with the window's other keys. `urgent = detector == ABSENCE or (severity == CRITICAL and rule_id is not in that set)`. `urgent` replaces `detector == ABSENCE` in the open-window test, and `_defer` gets `schedule=opened or urgent`.
- Subject: `[Mesh Things] {Still active: }{Critical: }{name or detector subject} - {device}`.
- Single email: `Alarm: {name}` above "Check" when there is a name, and `Severity` below it. Summary: names are read when it is sent. Critical entries come first, each starting with `[Critical]` or `[Warning]`, then the name or the detector subject. Entries of deleted rules keep the detector subject.

#### 9. `server/writer/point_builders.py`, `server/api/readings/influx_client.py`, `server/api/readings/serializers.py` (Modify)

- Tag `rule_id` and field `severity`, each only when present.
- Both alarm lists return them, and `rule_id` joins the sort columns after `repeat`. The `Alarm` serializer documents them as null for alarms stored before rules existed.

#### 10. Schema, examples and settings (Modify, Create)

- `server/mesh_things/src/mesh_things/__init__.py`: `0.10.0`. `scripts/regen-client-schema.sh` writes `client/openapi.json` and `client/_namespaces.pyi`.
- `server/mesh_things/examples/mesh_alarms.py` lists rules. New `server/mesh_things/examples/registry_alarm_rules.py` creates, pauses and deletes a range rule. `registry_curate_telemetry_catalog.py` loses the default detectors and the `--range-min` and `--range-max` options. `examples/README.md` follows.
- `env.example`: remove `ABSENCE_DETECTION__MISSED_INTERVALS` and `PATTERN_DETECTION__FLAT_VALUE_HOURS` with their comments, and add the 24-hour cap to the comment of `ABSENCE_DETECTION__REPEAT_FACTOR`.

#### 11. Backend tests (Modify, Create, Delete)

| File                                                                                                                                                                                                                       | What it covers                                                                                                                                                                                                                                                                                                                                                                                         |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `R/tests/test_alarm_rules.py` (Create)                                                                                                                                                                                     | Create, list, change, pause, delete. Every validation as a `subTest`. An omitted `PUT` field keeps its value. A rule of another device is 404. Pausing a rule with inverted limits. Publishing on write, allow, disallow and delete, also with a rejected and an allowed registration of one number. 502 undoes the change. `GET /detectors` and the constant query count, moved from the deleted file |
| `R/tests/test_alarm_rules_migration.py` (Create)                                                                                                                                                                           | Each row of the migration table, an interval of 2,147,483,647, a NaN limit, a device with rules deleted with plain SQL                                                                                                                                                                                                                                                                                 |
| `R/tests/test_alarm_opt_in.py`, `server/tests/test_alarm_opt_in.py` (Delete)                                                                                                                                               | The retired inheritance                                                                                                                                                                                                                                                                                                                                                                                |
| `R/tests/test_access.py`                                                                                                                                                                                                   | The new routes                                                                                                                                                                                                                                                                                                                                                                                         |
| `R/tests/test_mesh_visibility.py`, `test_kafka_contract.py`, `test_quality_config_publish.py`, `test_postprocessing.py`, `test_seed_measurement_catalog.py`, `test_sensor_discovery.py`, `test_quality_worker_contract.py` | Follow the new fields                                                                                                                                                                                                                                                                                                                                                                                  |
| `R/tests/test_absence.py`                                                                                                                                                                                                  | Two rules on one device, a two-day limit after a restart, the copy of the old memory, also when the old hash is empty                                                                                                                                                                                                                                                                                  |
| `R/tests/test_quality_alarms.py`                                                                                                                                                                                           | A critical alarm during an open window, once per window, and at once again in the next one. A window of 0. A failed one is retried in a minute. Two absence rules are both emailed. A paused or deleted rule sends nothing. A summary counts as emailing its rules                                                                                                                                     |
| `server/tests/test_pattern_detection.py`                                                                                                                                                                                   | Two range rules on one reading, critical first. One-sided limits. A changed limit alarms again after three readings, without the hourly wait. A paused rule raises nothing                                                                                                                                                                                                                             |
| `server/tests/test_completeness_alarms.py`                                                                                                                                                                                 | A rule paused and resumed. An absence rule shorter than the reading interval                                                                                                                                                                                                                                                                                                                           |
| `server/tests/test_point_builders.py`, `server/api/readings/tests/test_influx_client.py`                                                                                                                                   | Two rules at one time are two series. New columns                                                                                                                                                                                                                                                                                                                                                      |
| `server/tests/test_dedup.py`, `server/tests/test_kafka_contracts.py`, `server/mesh_things/tests/test_detectors.py`                                                                                                         | Follow the new state and signatures                                                                                                                                                                                                                                                                                                                                                                    |

#### 12. Generated client (`meshtastic-things-apps`, branch `feat/alarm-rules`)

- With the backend branch pushed: `OPENAPI_REF=feat/alarm-rules pnpm openapi:sync`. It writes `docs/openapi.json` and `packages/contracts/src/generated/`.

#### 13. `packages/domain/src/measurement/detectors.ts`, `packages/domain/tests/measurement/detectors.test.ts` (Delete)

- `validRangeIsPair` has no use left.

#### 14. `apps/web/src/features/alarm/` (Modify, Create, Delete)

- `repository.ts`: `onMesh`, `onDevice`, `create`, `update` and `remove`. `queries.ts`: `useMeshAlarmRulesQuery` and `useDeviceAlarmRulesQuery` replace `useMeshDetectorsQuery`.
- `model.ts`: `configuredAlarms(rules, devices)` returns `{ rule, device }` for every rule, sorted by device title. New `ruleLimits(rules): ValueLimits`.
- `use-rule-condition.ts` (Create): the text of a rule's condition.
- `use-alarm-filter-specs.ts`: a `severity` filter, and `DetectorEnum.options` alone, which now includes `absence`.
- `ui/alarm-rule-dialog.tsx` (Create): props `{ devices, rule?, deviceUuid?, channel?, onClose }`. `ui/duration-field.tsx` (Create): number and unit, giving seconds. `ui/severity-label.tsx` (Create): `StateLabel` with `error` for critical and `warning` for warning.
- `ui/alarm-bell-button.tsx`: props `{ device, channel, label }`, opens `AlarmRuleDialog` with `[device]`.
- Delete `ui/new-alarm-dialog.tsx`, `ui/alarm-detectors-form.tsx`, `ui/alarm-detectors-dialog.tsx` and `ui/absence-alarm-form.tsx`.

#### 15. Pages and device feature, under `apps/web/src/` (Modify)

- `pages/alarms/list/page.tsx`, `pages/alarms/list/configured-alarms.tsx`, `pages/alarms/list/alarm-history.tsx`: the columns above. The history's row id gains `rule_id`.
- `pages/devices/detail/channel-actions-menu.tsx`, `device-dashboard-tab.tsx`, `telemetry-variant-frame.tsx`, `use-device-channels.ts` and `device-status-tab.tsx`: the dialog, the limits and the silence alarms.
- `features/device/ui/settings-dialog.tsx`: no absence switch, the interval warning, and a publish interval hint that no longer mentions missed intervals. `features/device/repository.ts`: remove `measurementUpdate`.
- `locales/en.json`, `locales/es.json`: new texts, unused ones removed. The cooldown's hint on the profile page says that critical and silence alarms do not wait.

#### 16. Docs and tests

- `apps/docs/content/docs/en/` and `es/`: `quality.mdx`, `devices.mdx`, `data.mdx` (stored fields and tags) and `accounts.mdx` (critical alarms and the window).
- `docs/designs/alarm-rules.md` (Create): this document. `AGENTS.md`, line 11: severity carries the colour in the alarm tables.
- `apps/web/test/alarms.test.tsx`, `alarm-model.test.ts`, `device-detail.test.tsx`, `device-model.test.ts` and `fixtures-data.ts`: create with one limit, both empty refused, edit without touching a 75-second duration, pause, delete, silence suggestion, tightest limits, two rules on one reading in the history.

### Release steps

1.  Merge the backend pull request. Staging deploys by itself.
2.  On each installation run `python manage.py publish_quality_config` in the API container, and rebuild the quality worker where its profile runs.
3.  Merge the web pull request.
4.  In the next backend release, drop the old columns, the second foreign keys and the copy of the old absence memory.

### Going back

1.  Deploy the previous images. Rebuild the quality worker from the previous commit where its profile runs.
2.  Run `python manage.py publish_quality_config` without `--best-effort`.
3.  Before upgrading again, run `python manage.py migrate registry 0023` with the new image and delete the `registry:absence-rules*` Redis keys. The next upgrade then copies the settings again, including changes made meanwhile. Rules created in the new version are lost.

### Verification Plan

- **Backend**: the test files of section 11, `python manage.py makemigrations --check`, and `scripts/check-client-version.sh`.
- **Web**: `pnpm lint && pnpm typecheck && pnpm test && pnpm --filter web check-messages`.
- **Visual**: the alarms page, the dialog and a device page in a browser, light, dark and at 390 px wide.
- **Staging, after the deploy**: the number of rules matches the count the migration logged, and one range rule on a test node raises an alarm.

### Target Scope & File Boundary

The files named in sections 1 to 16 are the whole scope. Generated output is written by its generators only.

---

_Drafted with EGM_
