import { useCallback } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { humanize } from "@/lib/format";
import { channelShortName } from "@/lib/measurement";

// One name per Meshtastic Telemetry field (and blueprint output), shared by every variant that carries it.
const NAMES = defineMessages({
  air_util_tx: { id: "measurement.air_util_tx", defaultMessage: "Airtime used (TX)" },
  ammonium: { id: "measurement.ammonium", defaultMessage: "Ammonium" },
  barometric_pressure: { id: "measurement.barometric_pressure", defaultMessage: "Barometric pressure" },
  battery_level: { id: "measurement.battery_level", defaultMessage: "Battery level" },
  biochemical_oxygen_demand: {
    id: "measurement.biochemical_oxygen_demand",
    defaultMessage: "Biochemical oxygen demand",
  },
  channel_utilization: { id: "measurement.channel_utilization", defaultMessage: "Channel utilization" },
  chemical_oxygen_demand: { id: "measurement.chemical_oxygen_demand", defaultMessage: "Chemical oxygen demand" },
  co2: { id: "measurement.co2", defaultMessage: "CO2" },
  co2_humidity: { id: "measurement.co2_humidity", defaultMessage: "CO2 sensor humidity" },
  co2_temperature: { id: "measurement.co2_temperature", defaultMessage: "CO2 sensor temperature" },
  current: { id: "measurement.current", defaultMessage: "Current" },
  diskfree1_bytes: { id: "measurement.diskfree1_bytes", defaultMessage: "Free disk (/)" },
  diskfree2_bytes: { id: "measurement.diskfree2_bytes", defaultMessage: "Free disk 2" },
  diskfree3_bytes: { id: "measurement.diskfree3_bytes", defaultMessage: "Free disk 3" },
  dissolved_oxygen: { id: "measurement.dissolved_oxygen", defaultMessage: "Dissolved oxygen" },
  distance: { id: "measurement.distance", defaultMessage: "Distance" },
  electrical_conductivity: { id: "measurement.electrical_conductivity", defaultMessage: "Electrical conductivity" },
  form_formaldehyde: { id: "measurement.form_formaldehyde", defaultMessage: "Formaldehyde" },
  form_humidity: { id: "measurement.form_humidity", defaultMessage: "Formaldehyde sensor humidity" },
  form_temperature: { id: "measurement.form_temperature", defaultMessage: "Formaldehyde sensor temperature" },
  freemem_bytes: { id: "measurement.freemem_bytes", defaultMessage: "Free memory" },
  gas_resistance: { id: "measurement.gas_resistance", defaultMessage: "Gas resistance" },
  heap_free_bytes: { id: "measurement.heap_free_bytes", defaultMessage: "Free heap" },
  heap_total_bytes: { id: "measurement.heap_total_bytes", defaultMessage: "Total heap" },
  heart_bpm: { id: "measurement.heart_bpm", defaultMessage: "Heart rate" },
  hop_exhausted_packets: { id: "measurement.hop_exhausted_packets", defaultMessage: "Hop-exhausted packets" },
  iaq: { id: "measurement.iaq", defaultMessage: "Indoor air quality (IAQ)" },
  ir_lux: { id: "measurement.ir_lux", defaultMessage: "Infrared light" },
  lightning_distance_km: { id: "measurement.lightning_distance_km", defaultMessage: "Lightning distance" },
  lightning_strike_count_1h: { id: "measurement.lightning_strike_count_1h", defaultMessage: "Lightning strikes (1 h)" },
  load1: { id: "measurement.load1", defaultMessage: "Load (1 min)" },
  load5: { id: "measurement.load5", defaultMessage: "Load (5 min)" },
  load15: { id: "measurement.load15", defaultMessage: "Load (15 min)" },
  lux: { id: "measurement.lux", defaultMessage: "Illuminance" },
  nitrate: { id: "measurement.nitrate", defaultMessage: "Nitrate" },
  nitrogen: { id: "measurement.nitrogen", defaultMessage: "Nitrogen" },
  nodeinfo_cache_hits: { id: "measurement.nodeinfo_cache_hits", defaultMessage: "NodeInfo cache hits" },
  noise_floor: { id: "measurement.noise_floor", defaultMessage: "Noise floor" },
  num_online_nodes: { id: "measurement.num_online_nodes", defaultMessage: "Online nodes" },
  num_packets_rx: { id: "measurement.num_packets_rx", defaultMessage: "Packets received" },
  num_packets_rx_bad: { id: "measurement.num_packets_rx_bad", defaultMessage: "Bad packets received" },
  num_packets_tx: { id: "measurement.num_packets_tx", defaultMessage: "Packets sent" },
  num_rx_dupe: { id: "measurement.num_rx_dupe", defaultMessage: "Duplicate packets received" },
  num_total_nodes: { id: "measurement.num_total_nodes", defaultMessage: "Total nodes" },
  num_tx_dropped: { id: "measurement.num_tx_dropped", defaultMessage: "Packets dropped" },
  num_tx_relay: { id: "measurement.num_tx_relay", defaultMessage: "Packets relayed" },
  num_tx_relay_canceled: { id: "measurement.num_tx_relay_canceled", defaultMessage: "Relays canceled" },
  orp: { id: "measurement.orp", defaultMessage: "Redox potential (ORP)" },
  packets_inspected: { id: "measurement.packets_inspected", defaultMessage: "Packets inspected" },
  particles_tps: { id: "measurement.particles_tps", defaultMessage: "Typical particle size" },
  ph: { id: "measurement.ph", defaultMessage: "pH" },
  phosphorus: { id: "measurement.phosphorus", defaultMessage: "Phosphorus" },
  pm_humidity: { id: "measurement.pm_humidity", defaultMessage: "PM sensor humidity" },
  pm_nox_idx: { id: "measurement.pm_nox_idx", defaultMessage: "NOx index" },
  pm_status_flags: { id: "measurement.pm_status_flags", defaultMessage: "PM sensor status" },
  pm_temperature: { id: "measurement.pm_temperature", defaultMessage: "PM sensor temperature" },
  pm_voc_idx: { id: "measurement.pm_voc_idx", defaultMessage: "VOC index" },
  position_dedup_drops: { id: "measurement.position_dedup_drops", defaultMessage: "Duplicate positions dropped" },
  potassium: { id: "measurement.potassium", defaultMessage: "Potassium" },
  radiation: { id: "measurement.radiation", defaultMessage: "Radiation" },
  rainfall_1h: { id: "measurement.rainfall_1h", defaultMessage: "Rainfall (1 h)" },
  rainfall_24h: { id: "measurement.rainfall_24h", defaultMessage: "Rainfall (24 h)" },
  rate_limit_drops: { id: "measurement.rate_limit_drops", defaultMessage: "Rate-limit drops" },
  relative_humidity: { id: "measurement.relative_humidity", defaultMessage: "Relative humidity" },
  router_hops_preserved: { id: "measurement.router_hops_preserved", defaultMessage: "Router hops preserved" },
  salinity: { id: "measurement.salinity", defaultMessage: "Salinity" },
  soil_moisture: { id: "measurement.soil_moisture", defaultMessage: "Soil moisture" },
  soil_ph: { id: "measurement.soil_ph", defaultMessage: "Soil pH" },
  soil_temperature: { id: "measurement.soil_temperature", defaultMessage: "Soil temperature" },
  solar_irradiance: { id: "measurement.solar_irradiance", defaultMessage: "Solar irradiance" },
  spO2: { id: "measurement.spO2", defaultMessage: "Blood oxygen (SpO2)" },
  temperature: { id: "measurement.temperature", defaultMessage: "Temperature" },
  turbidity: { id: "measurement.turbidity", defaultMessage: "Turbidity" },
  unknown_packet_drops: { id: "measurement.unknown_packet_drops", defaultMessage: "Unknown packets dropped" },
  uptime_seconds: { id: "measurement.uptime_seconds", defaultMessage: "Uptime" },
  uv_lux: { id: "measurement.uv_lux", defaultMessage: "UV light" },
  voltage: { id: "measurement.voltage", defaultMessage: "Voltage" },
  weight: { id: "measurement.weight", defaultMessage: "Weight" },
  white_lux: { id: "measurement.white_lux", defaultMessage: "White light" },
  wind_direction: { id: "measurement.wind_direction", defaultMessage: "Wind direction" },
  wind_gust: { id: "measurement.wind_gust", defaultMessage: "Wind gust" },
  wind_lull: { id: "measurement.wind_lull", defaultMessage: "Wind lull" },
  wind_speed: { id: "measurement.wind_speed", defaultMessage: "Wind speed" },
  // Blueprint outputs (common/algorithms).
  absolute_humidity: { id: "measurement.absolute_humidity", defaultMessage: "Absolute humidity" },
  calibrated: { id: "measurement.calibrated", defaultMessage: "Calibrated" },
  concentration_ppb: { id: "measurement.concentration_ppb", defaultMessage: "Concentration (ppb)" },
  concentration_ugm3: { id: "measurement.concentration_ugm3", defaultMessage: "Concentration (µg/m³)" },
  corrected: { id: "measurement.corrected", defaultMessage: "Corrected" },
  dew_point: { id: "measurement.dew_point", defaultMessage: "Dew point" },
});

// Numbered families: the firmware repeats these per sensor channel or particle size.
const PATTERNS = defineMessages({
  adcVoltage: { id: "measurement.pattern.adcVoltage", defaultMessage: "ADC voltage, channel {n}" },
  oneWireTemperature: {
    id: "measurement.pattern.oneWireTemperature",
    defaultMessage: "1-Wire temperature, channel {n}",
  },
  channelVoltage: { id: "measurement.pattern.channelVoltage", defaultMessage: "Voltage, channel {n}" },
  channelCurrent: { id: "measurement.pattern.channelCurrent", defaultMessage: "Current, channel {n}" },
  particles: { id: "measurement.pattern.particles", defaultMessage: "Particles {size, number, ::.0} µm" },
  pmStandard: { id: "measurement.pattern.pmStandard", defaultMessage: "PM{size, number, ::.0} (standard)" },
  pmEnvironmental: {
    id: "measurement.pattern.pmEnvironmental",
    defaultMessage: "PM{size, number, ::.0} (environmental)",
  },
});

/**
 * The reader's name for a channel, in the UI language: its field's translation, else the catalog's
 * display name, else the field itself in words. Channels end in their field (`environment.temperature`).
 */
export function useMeasurementName(): (channel: string, displayName?: string | null) => string {
  const { formatMessage } = useIntl();
  return useCallback(
    (channel, displayName) => {
      // react-intl types a defineMessages entry as taking no values; these take {n} or {size}.
      const say = (message: MessageDescriptor, values: Record<string, string | number | undefined>) =>
        formatMessage(message, values);
      const field = channelShortName(channel);
      if (Object.hasOwn(NAMES, field)) {
        return formatMessage(NAMES[field as keyof typeof NAMES]);
      }
      let match: RegExpMatchArray | null;
      if ((match = field.match(/^adc_voltage_ch(\d+)$/))) {
        return say(PATTERNS.adcVoltage, { n: match[1] });
      }
      if ((match = field.match(/^one_wire_temperature_ch(\d+)$/))) {
        return say(PATTERNS.oneWireTemperature, { n: match[1] });
      }
      if ((match = field.match(/^ch(\d+)_voltage$/))) {
        return say(PATTERNS.channelVoltage, { n: match[1] });
      }
      if ((match = field.match(/^ch(\d+)_current$/))) {
        return say(PATTERNS.channelCurrent, { n: match[1] });
      }
      // pm25 -> 2.5, 03um -> 0.3: the firmware writes sizes in tenths.
      if ((match = field.match(/^particles_(\d+)um$/))) {
        return say(PATTERNS.particles, { size: Number(match[1]) / 10 });
      }
      if ((match = field.match(/^pm(\d+)_(standard|environmental)$/))) {
        return say(match[2] === "standard" ? PATTERNS.pmStandard : PATTERNS.pmEnvironmental, {
          size: Number(match[1]) / 10,
        });
      }
      if (displayName) {
        return displayName;
      }
      return humanize(field);
    },
    [formatMessage],
  );
}
