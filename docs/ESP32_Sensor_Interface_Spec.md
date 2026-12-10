# ESP32 Soil Sensor Firmware Interface Specification

## 1. Overview
This document specifies the hardware, pinout, payload format, communication protocol, and retry behavior required for an ESP32 micro-controller node publishing live soil telemetry to ThingSpeak and AgriAssist-XAI.

---

## 2. Hardware Hardware Mapping
| Sensor Type | Parameters Measured | Interface / Protocol | ThingSpeak Field | Units |
| :--- | :--- | :--- | :--- | :--- |
| **RS485 NPK Sensor (JXCT/7-in-1)** | Nitrogen ($N$), Phosphorus ($P$), Potassium ($K$) | Modbus RTU over RS485 (MAX485 module) | `field1`, `field2`, `field3` | $\text{mg/kg}$ ($\text{ppm}$) |
| **Soil pH Electrode** | Soil pH | Analog ADC ($0-3.3\text{V}$) with Op-Amp driver | `field4` | $\text{pH}$ ($3.0-11.0$) |
| **Soil Moisture Sensor** | Moisture Percentage | Capacitive ADC / RS485 | `field5` | $\%$ |
| **DHT22 / BME280** | Air Temperature & Air Humidity | OneWire / $\text{I}^2\text{C}$ | `field6` (Humidity) | $\%$ |

---

## 3. Communication & Post Protocol
- **Transport**: HTTPS POST to `https://api.thingspeak.com/update`
- **Headers**: `Content-Type: application/x-www-form-urlencoded`
- **Transmission Interval**: Every **15 minutes** ($900\text{ seconds}$).

### Payload Format:
```http
POST /update HTTP/1.1
Host: api.thingspeak.com
Content-Type: application/x-www-form-urlencoded

api_key=YOUR_WRITE_API_KEY&field1=40.0&field2=25.0&field3=30.0&field4=6.8&field5=45.0&field6=65.0
```

---

## 4. Time Synchronization & Offline Buffering
- **Timestamping**: Node fetches UTC time on boot via NTP (`pool.ntp.org`).
- **Offline Buffering**: If Wi-Fi or cellular connection drops:
  - Store up to 100 sensor telemetry readings in ESP32 SPIFFS/LittleFS flash memory with ISO 8601 timestamps.
  - Flush buffered readings sequentially upon reconnection using `created_at` timestamp parameter.

---

## 5. Calibration Note & Field Trial Requirements
Low-cost NPK sensors are indicative. Hardware nodes must not report uncalibrated data as laboratory-certified. AgriAssist-XAI automatically labels raw sensor readings as `sensor_uncalibrated` until 5 laboratory soil card calibration pairs are recorded.
