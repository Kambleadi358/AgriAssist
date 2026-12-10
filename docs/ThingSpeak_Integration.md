# ThingSpeak Live Soil Sensor Integration & Data Provenance Guide

## 1. Overview
The AgriAssist-XAI platform integrates live soil telemetry from ThingSpeak IoT channels to populate soil parameters ($N$, $P$, $K$, $\text{pH}$, soil moisture, air humidity) dynamically into all decision endpoints without requiring physical hardware modifications.

---

## 2. Environment Configuration (`.env`)
Create or edit `.env` in the root directory:
```env
THINGSPEAK_CHANNEL_ID=1234567
THINGSPEAK_READ_API_KEY=YOUR_READ_API_KEY_HERE
STALE_AFTER_HOURS=24
SOIL_DEPTH_M=0.15
BULK_DENSITY_KG_M3=1300
THINGSPEAK_FIELD_MAP={"field1":{"name":"N","unit":"mg_per_kg"},"field2":{"name":"P","unit":"mg_per_kg"},"field3":{"name":"K","unit":"mg_per_kg"},"field4":{"name":"pH","unit":""},"field5":{"name":"soil_moisture","unit":"percent"},"field6":{"name":"air_humidity","unit":"percent"}}
```

> [!CAUTION]
> **Security Requirement**: `THINGSPEAK_READ_API_KEY` is redacted as `"REDACTED"` in all public API responses and logs (`/api/v1/soil/sensor/status`). Never output raw API keys.

---

## 3. Sensor Unit Conversion Math
IoT NPK sensors measure nutrient concentrations in **mg/kg (ppm)**. The AgriAssist-XAI yield and fertilizer models require soil nutrients in **kg/ha**.

$$\text{Soil Nutrients (kg/ha)} = \text{Reading (mg/kg)} \times \text{Depth (m)} \times \text{Bulk Density (kg/m}^3\text{)} \times 0.01$$

With default agronomic sampling parameters:
- Sampling Depth: $0.15\text{ m}$ ($15\text{ cm}$)
- Bulk Density: $1300\text{ kg/m}^3$

$$\text{Multiplier} = 0.15 \times 1300 \times 0.01 = 1.95$$

### Worked Verification Example:
$$\text{Sensor N Reading} = 40.0\text{ mg/kg}$$
$$\text{Converted N} = 40.0 \times 1.95 = 78.0\text{ kg/ha}$$

---

## 4. Sampling & Posting Recommendations
- **Posting Interval**: Free ThingSpeak channels allow updates every 15 seconds. For agricultural soil monitoring, post every **15 to 30 minutes** to conserve device battery and sensor lifespan.
- **Stale Reading Policy**: Readings older than 24 hours (`STALE_AFTER_HOURS`) are flagged `is_stale: true` and cannot be used silently for high-confidence guidance.

---

## 5. Provenance Precedence Order
When processing requests across decision endpoints (`/api/v1/soil/analysis`, `/api/v1/crop/recommendation`, `/api/v1/report/full`):
1. **Farmer Manual Input**: Explicit laboratory soil card values always override sensor feeds.
2. **Fresh Calibrated Sensor**: Sensor reading with $\ge 5$ paired calibration samples (`sensor_calibrated`).
3. **Fresh Uncalibrated Sensor**: Raw converted sensor reading (`sensor_uncalibrated`).
4. **District Aggregate**: Aggregated baseline Soil Quality Index from national database.
5. **Unverified Fallback**: Neutral fallback baseline when no data is present.

---

## 6. Calibration Field Trial Requirements
Low-cost Optical/RS485 NPK sensors produce indicative field estimates. To calibrate:
1. Collect paired (Sensor Reading $S_i$, Lab Soil Test Card $L_i$) samples from the same field location.
2. Store at least $N = 5$ paired samples.
3. Compute linear regression slope/offset per nutrient ($N, P, K, \text{pH}$).
4. Populate calibration parameters in `.env`.
