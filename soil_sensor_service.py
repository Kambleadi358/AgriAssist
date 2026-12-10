"""
ThingSpeak Live Soil Sensor & Provenance Intelligence Service (AgriAssist-XAI Step 6).
Handles ThingSpeak feed fetching, range validation, stale detection, unit conversion (mg/kg -> kg/ha),
calibration gating, and unified soil input provenance management.
"""

import os, time, json, datetime, urllib.request, urllib.error
from typing import Optional, Dict, Any

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

PROVENANCE_METADATA = {
    "lab_soil_card": {
        "confidence_grade": "LAB_GRADE_CONFIRMED",
        "warning_en": None,
        "warning_mr": None,
        "badge_color": "badge-green"
    },
    "farmer_manual": {
        "confidence_grade": "FARMER_MANUAL_INPUT",
        "warning_en": "Values entered manually by farmer. Ensure lab test card accuracy.",
        "warning_mr": "शेतकऱ्याने व्यक्तिशः प्रविष्ट केलेली मूल्ये. प्रयोगशाळा चाचणी अहवालाची खात्री करा.",
        "badge_color": "badge-green"
    },
    "sensor_calibrated": {
        "confidence_grade": "CALIBRATED_SENSOR_READING",
        "warning_en": "Calibrated IoT sensor feed active. Periodic laboratory recalibration recommended.",
        "warning_mr": "अंशशोधित IoT सेन्सर फीड सुरू आहे. नियतकालिक प्रयोगशाळा कॅलिब्रेशनची शिफारस केली जाते.",
        "badge_color": "badge-blue"
    },
    "sensor_uncalibrated": {
        "confidence_grade": "UNCALIBRATED_SENSOR_READING",
        "warning_en": "Low-cost IoT soil sensor reading. Indicative field estimate — not a lab-equivalent soil card.",
        "warning_mr": "कमी खर्चाची IoT माती सेन्सर नोंद. हे शेत अंदाज दर्शवते — प्रयोगशाळा चाचणी अहवालासमक्ष नाही.",
        "badge_color": "badge-amber"
    },
    "district_aggregate": {
        "confidence_grade": "DISTRICT_AGGREGATE_BASELINE",
        "warning_en": "Evaluated using district-level aggregated Soil Quality Index (SQI) baseline.",
        "warning_mr": "जिल्हा-स्तरीय एकत्रित माती गुणवत्ता निर्देशांकावर आधारित अंदाज.",
        "badge_color": "badge-slate"
    },
    "unverified_fallback": {
        "confidence_grade": "UNVERIFIED_WITHOUT_SOIL_CARD",
        "warning_en": "No soil test values provided. Using neutral climate-only fallback baseline.",
        "warning_mr": "माती मूल्ये दिलेली नाहीत. अनिश्चित हवामान अंदाज वापरला जात आहे.",
        "badge_color": "badge-amber"
    },
    "simulated": {
        "confidence_grade": "SIMULATED_TEST_DATA",
        "warning_en": "SIMULATED — NOT REAL FIELD DATA. Used strictly for software seam verification.",
        "warning_mr": "सिम्युलेटेड — वास्तविक शेत डेटा नाही. केवळ सॉफ्टवेअर तपासणीसाठी वापरले आहे.",
        "badge_color": "badge-purple"
    },
    "demo_example": {
        "confidence_grade": "DEMO_EXAMPLE_ILLUSTRATIVE",
        "warning_en": "Illustrative example numbers, not actual field measurements.",
        "warning_mr": "हे प्रात्यक्षिक उदाहरणाचे आकडे आहेत, प्रत्यक्ष शेतातील मोजमाप नाही.",
        "badge_color": "badge-purple"
    }
}

# Physical valid ranges for sensor fields
PHYSICAL_RANGES = {
    "N": (0.0, 500.0),
    "P": (0.0, 300.0),
    "K": (0.0, 500.0),
    "pH": (3.0, 11.0),
    "soil_moisture": (0.0, 100.0),
    "ec": (0.0, 20000.0),
    "soil_temperature": (-10.0, 60.0),
    "air_humidity": (0.0, 100.0),
    "tcs_red": (0.0, 65535.0),
    "tcs_green": (0.0, 65535.0),
    "tcs_blue": (0.0, 65535.0),
    "tcs_clear": (0.0, 65535.0)
}

class SoilSensorService:
    _cache_data: Optional[Dict[str, Any]] = None
    _cache_timestamp: float = 0.0

    @classmethod
    def get_config(cls) -> Dict[str, Any]:
        load_dotenv(override=True)
        channel_id = os.getenv("THINGSPEAK_CHANNEL_ID", "").strip()
        api_key = os.getenv("THINGSPEAK_READ_API_KEY", "").strip()
        stale_hours = float(os.getenv("STALE_AFTER_HOURS", "24"))
        depth_m = float(os.getenv("SOIL_DEPTH_M", "0.15"))
        bulk_density = float(os.getenv("BULK_DENSITY_KG_M3", "1300"))

        raw_map = os.getenv("THINGSPEAK_FIELD_MAP", "")
        field_map = {}
        if raw_map:
            try:
                field_map = json.loads(raw_map)
            except Exception:
                field_map = {}
        if not field_map:
            field_map = {
                "field1": {"name": "N", "unit": "mg_per_kg"},
                "field2": {"name": "P", "unit": "mg_per_kg"},
                "field3": {"name": "K", "unit": "mg_per_kg"},
                "field4": {"name": "pH", "unit": ""},
                "field5": {"name": "soil_moisture", "unit": "percent"},
                "field6": {"name": "air_humidity", "unit": "percent"}
            }

        return {
            "channel_id": channel_id,
            "api_key": api_key,
            "stale_hours": stale_hours,
            "depth_m": depth_m,
            "bulk_density": bulk_density,
            "field_map": field_map,
            "is_configured": bool(channel_id)
        }

    @classmethod
    def convert_mg_per_kg_to_kg_per_ha(cls, val_mg_kg: float, depth_m: float = 0.15, bulk_density: float = 1300.0) -> float:
        """
        Explicit unit conversion function:
        kg/ha = mg/kg x depth (m) x bulk_density (kg/m3) x 0.01
        With defaults (0.15m depth, 1300 kg/m3 density): multiplier = 0.15 * 1300 * 0.01 = 1.95
        Worked Example: 40.0 mg/kg -> 40.0 * 1.95 = 78.0 kg/ha.
        """
        multiplier = depth_m * bulk_density * 0.01
        return round(val_mg_kg * multiplier, 2)

    @classmethod
    def estimate_and_adjust_ph_from_npk(
        cls,
        n_mg_kg: float,
        p_mg_kg: float,
        k_mg_kg: float,
        base_ph: float = 6.8
    ) -> Dict[str, Any]:
        """
        Estimates and adjusts soil pH from real-time NPK sensor values (mg/kg)
        when no dedicated hardware pH probe is present.
        - Higher Nitrogen (N) tends to acidify soil via nitrification (lowers pH).
        - Higher Potassium (K) is a base cation that buffers/raises pH.
        - Phosphorus (P) provides mild buffering around neutral.
        """
        n_delta = -0.004 * (float(n_mg_kg) - 50.0)
        k_delta = 0.003 * (float(k_mg_kg) - 50.0)
        p_delta = 0.001 * (float(p_mg_kg) - 30.0)
        raw_delta = n_delta + k_delta + p_delta
        clamped_delta = max(-1.2, min(1.2, raw_delta))
        adjusted_ph = round(max(4.5, min(8.8, float(base_ph) + clamped_delta)), 2)

        return {
            "base_ph": float(base_ph),
            "adjusted_ph": adjusted_ph,
            "delta": round(clamped_delta, 3),
            "npk_mg_kg": {"N": float(n_mg_kg), "P": float(p_mg_kg), "K": float(k_mg_kg)},
            "source": "npk_adjusted_estimate",
            "reason_en": (
                f"Soil pH adjusted from {base_ph:.1f} to {adjusted_ph:.2f} "
                f"based on live NPK ({n_mg_kg:.1f}/{p_mg_kg:.1f}/{k_mg_kg:.1f} mg/kg)."
            ),
        }

    @classmethod
    def fetch_latest_reading(cls, force_refresh: bool = False) -> Dict[str, Any]:
        config = cls.get_config()
        if not config["is_configured"]:
            return {
                "status": "unconfigured",
                "message": "Sensor not configured. Set THINGSPEAK_CHANNEL_ID in environment.",
                "provenance": "unverified_fallback"
            }

        now = time.time()
        if not force_refresh and cls._cache_data and (now - cls._cache_timestamp < 15.0):
            return cls._cache_data

        url = f"https://api.thingspeak.com/channels/{config['channel_id']}/feeds/last.json"
        if config["api_key"]:
            url += f"?api_key={config['api_key']}"

        try:
            req = urllib.request.Request(url, headers={"User-Agent": "AgriAssist-XAI/2.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode())
        except Exception as e:
            return {
                "status": "error",
                "message": f"ThingSpeak connection error: {str(e)}",
                "provenance": "unverified_fallback"
            }

        parsed = cls.parse_thingspeak_feed(data, config)
        cls._cache_data = parsed
        cls._cache_timestamp = now
        return parsed

    @classmethod
    def parse_thingspeak_feed(cls, feed_json: Dict[str, Any], config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        if not config:
            config = cls.get_config()

        if not isinstance(feed_json, dict) or not feed_json.get("created_at"):
            return {
                "status": "no_data",
                "device_id": f"TS-{config['channel_id']}",
                "message": "ThingSpeak channel connected, waiting for first ESP32 telemetry upload.",
                "provenance": "unverified_fallback",
                "readings_raw": {},
                "readings_converted_kg_ha": {}
            }
        created_at_str = feed_json.get("created_at")

        # Calculate reading age in hours
        try:
            reading_dt = datetime.datetime.fromisoformat(created_at_str.replace("Z", "+00:00"))
            now_dt = datetime.datetime.now(datetime.timezone.utc)
            age_seconds = (now_dt - reading_dt).total_seconds()
            age_hours = age_seconds / 3600.0
        except Exception:
            age_hours = 0.0

        is_stale = age_hours > config["stale_hours"]
        is_simulated = str(feed_json.get("entry_id", "")).startswith("SIM") or feed_json.get("simulated", False)

        field_map = config["field_map"]
        readings_raw = {}
        readings_converted = {}
        range_warnings = []

        for f_key, f_meta in field_map.items():
            name = f_meta["name"]
            unit = f_meta.get("unit", "")
            raw_val_str = feed_json.get(f_key)

            if raw_val_str is not None and str(raw_val_str).strip() != "":
                try:
                    val = float(raw_val_str)
                    # Range validation check
                    if name in PHYSICAL_RANGES:
                        r_min, r_max = PHYSICAL_RANGES[name]
                        if not (r_min <= val <= r_max):
                            range_warnings.append(f"{name} value {val} out of physical range [{r_min}, {r_max}]")
                            continue

                    readings_raw[name] = val
                    # Unit conversion if mg_per_kg
                    if unit == "mg_per_kg":
                        readings_converted[name] = cls.convert_mg_per_kg_to_kg_per_ha(val, config["depth_m"], config["bulk_density"])
                    else:
                        readings_converted[name] = val
                except ValueError:
                    pass

        # Estimate & adjust soil pH from real-time NPK if no hardware pH sensor is present
        ph_estimation = None
        if "pH" not in readings_raw and all(k in readings_raw for k in ("N", "P", "K")):
            ph_estimation = cls.estimate_and_adjust_ph_from_npk(
                readings_raw["N"], readings_raw["P"], readings_raw["K"]
            )
            readings_raw["pH"] = ph_estimation["adjusted_ph"]
            readings_converted["pH"] = ph_estimation["adjusted_ph"]

        # Provenance determination
        if is_simulated:
            provenance = "simulated"
        elif is_stale:
            provenance = "sensor_uncalibrated"
        else:
            # Check calibration config (>= 5 paired samples)
            n_pairs = int(os.getenv("CALIBRATION_PAIRS_COUNT", "0"))
            provenance = "sensor_calibrated" if n_pairs >= 5 else "sensor_uncalibrated"

        meta = PROVENANCE_METADATA[provenance]

        return {
            "status": "stale" if is_stale else "valid",
            "device_id": f"TS-{config['channel_id']}",
            "created_at_utc": created_at_str,
            "age_hours": round(age_hours, 2),
            "is_stale": is_stale,
            "provenance": provenance,
            "confidence_grade": meta["confidence_grade"],
            "warning_english": meta["warning_en"] if not is_stale else f"Sensor reading is stale ({age_hours:.1f}h old > {config['stale_hours']}h limit). Cannot be used silently.",
            "warning_marathi": meta["warning_mr"] if not is_stale else f"सेन्सर नोंद जुनी आहे ({age_hours:.1f} तास > {config['stale_hours']} तास मर्यादा). वापरता येत नाही.",
            "badge_color": meta["badge_color"],
            "banner_text": "SIMULATED — NOT REAL FIELD DATA" if is_simulated else None,
            "readings_raw": readings_raw,
            "readings_converted_kg_ha": readings_converted,
            "ph_estimation": ph_estimation,
            "range_warnings": range_warnings,
            "conversion_assumptions": {
                "sampling_depth_m": config["depth_m"],
                "bulk_density_kg_m3": config["bulk_density"],
                "formula": "kg/ha = mg/kg x depth_m x bulk_density x 0.01 (multiplier: 1.95)"
            }
        }
