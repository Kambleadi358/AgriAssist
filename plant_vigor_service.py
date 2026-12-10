"""
Plant Vigor Index (RGB Proxy) Telemetry & Analysis Service (AgriAssist-XAI Step 5).
Processes raw RGB optical sensor readings to compute the Excess Green Index (ExG = 2G - R - B)
and normalized 0-100 Vigor Score.

STRICT AGROMIC HONESTY RULE:
This module is strictly EXPERIMENTAL and UNVALIDATED. It carries `is_experimental: True`
and visible warnings in English and Marathi. It NEVER alters or blends into XGBoost yield
predictions, economic profitability calculations, or fertilizer recommendations.
"""

import os, time, json, datetime, urllib.request, urllib.error
from typing import Optional, Dict, Any, Tuple

from dotenv import load_dotenv
load_dotenv()

VIGOR_PROVENANCE = {
    "sensor_live": {
        "confidence_grade": "EXPERIMENTAL_OPTICAL_SENSOR",
        "warning_en": "Experimental optical measurement — not a validated agronomic diagnostic.",
        "warning_mr": "प्रयोगात्मक दृष्टी मोजमाप — हे अधिकृत कृषी निदान नाही.",
        "badge_color": "badge-amber"
    },
    "simulated": {
        "confidence_grade": "SIMULATED_VIGOR_DATA",
        "warning_en": "SIMULATED — NOT REAL FIELD DATA. Used strictly for software seam verification.",
        "warning_mr": "सिम्युलेटेड — वास्तविक शेत डेटा नाही. केवळ सॉफ्टवेअर तपासणीसाठी वापरले आहे.",
        "badge_color": "badge-purple"
    },
    "unconfigured": {
        "confidence_grade": "NOT_CONFIGURED",
        "warning_en": "Plant Vigor RGB Sensor not configured.",
        "warning_mr": "वनस्पती विगोर RGB सेन्सर कॉन्फिगर केलेले नाही.",
        "badge_color": "badge-slate"
    }
}

class PlantVigorService:
    _cache_data: Optional[Dict[str, Any]] = None
    _cache_timestamp: float = 0.0

    @staticmethod
    def compute_exg_and_score(r: float, g: float, b: float) -> Tuple[float, float]:
        """
        Computes Excess Green Index (ExG) and normalized Vigor Score (0-100).
        ExG = 2G - R - B
        Score = clamp(((ExG + 50) / 200) * 100, 0.0, 100.0)
        """
        r_c = max(0.0, min(255.0, float(r)))
        g_c = max(0.0, min(255.0, float(g)))
        b_c = max(0.0, min(255.0, float(b)))

        exg = 2.0 * g_c - r_c - b_c
        raw_score = ((exg + 50.0) / 200.0) * 100.0
        score = max(0.0, min(100.0, round(raw_score, 1)))
        return round(exg, 1), score

    @staticmethod
    def classify_vigor_tier(score: float) -> str:
        """
        Maps normalized Vigor Score (0-100) to 3-tier classification:
        - 70 to 100: GOOD
        - 40 to 69: MODERATE
        - 0 to 39: BAD
        """
        if score >= 70.0:
            return "GOOD"
        elif score >= 40.0:
            return "MODERATE"
        else:
            return "BAD"

    @classmethod
    def get_config(cls) -> Dict[str, Any]:
        channel_id = os.getenv("THINGSPEAK_VIGOR_CHANNEL_ID", "").strip()
        api_key = os.getenv("THINGSPEAK_VIGOR_READ_API_KEY", "").strip()
        stale_hours = float(os.getenv("STALE_AFTER_HOURS", "24"))

        raw_map = os.getenv("THINGSPEAK_VIGOR_FIELD_MAP", "")
        field_map = {}
        if raw_map:
            try:
                field_map = json.loads(raw_map)
            except Exception:
                field_map = {}
        if not field_map:
            field_map = {
                "field1": {"name": "R"},
                "field2": {"name": "G"},
                "field3": {"name": "B"},
                "field4": {"name": "clear"}
            }

        return {
            "is_configured": bool(channel_id and channel_id != "YOUR_CHANNEL_ID"),
            "channel_id": channel_id if channel_id else None,
            "read_api_key": api_key if api_key else None,
            "stale_after_hours": stale_hours,
            "field_map": field_map
        }

    @classmethod
    def get_status(cls) -> Dict[str, Any]:
        cfg = cls.get_config()
        return {
            "status": "success",
            "data": {
                "is_configured": cfg["is_configured"],
                "channel_id": cfg["channel_id"],
                "read_api_key": "REDACTED" if cfg["read_api_key"] else None,
                "stale_after_hours": cfg["stale_after_hours"],
                "formula": "ExG = 2G - R - B; VigorScore = clamp(((ExG + 50)/200)*100, 0, 100)",
                "tiers": {"GOOD": "70-100", "MODERATE": "40-69", "BAD": "0-39"},
                "is_experimental": True,
                "warning_english": "Experimental — not a validated agronomic measurement",
                "warning_marathi": "प्रयोगात्मक — हे अधिकृत कृषी मोजमाप नाही"
            }
        }

    @classmethod
    def parse_feed_entry(cls, entry: Dict[str, Any], cfg: Dict[str, Any]) -> Dict[str, Any]:
        field_map = cfg["field_map"]
        r, g, b, clear = 120.0, 160.0, 90.0, 300.0
        
        for field_key, meta in field_map.items():
            name = meta.get("name")
            val_str = entry.get(field_key)
            if val_str is not None:
                try:
                    val = float(val_str)
                    if name == "R": r = val
                    elif name == "G": g = val
                    elif name == "B": b = val
                    elif name == "clear": clear = val
                except (ValueError, TypeError):
                    pass

        exg, score = cls.compute_exg_and_score(r, g, b)
        tier = cls.classify_vigor_tier(score)

        # Parse timestamp
        created_at_str = entry.get("created_at")
        is_stale = False
        hours_old = 0.0
        if created_at_str:
            try:
                dt = datetime.datetime.fromisoformat(created_at_str.replace("Z", "+00:00"))
                now = datetime.datetime.now(datetime.timezone.utc)
                hours_old = (now - dt).total_seconds() / 3600.0
                if hours_old > cfg["stale_after_hours"]:
                    is_stale = True
            except Exception:
                pass

        # Check for simulated flag
        status_field = entry.get("status", "") or ""
        is_simulated = "simulated" in status_field.lower()

        provenance_key = "simulated" if is_simulated else "sensor_live"
        prov_meta = VIGOR_PROVENANCE[provenance_key]

        return {
            "R": r,
            "G": g,
            "B": b,
            "clear": clear,
            "exg": exg,
            "vigor_index_experimental": score,
            "vigor_tier": tier,
            "is_experimental": True,
            "is_stale": is_stale,
            "hours_old": round(hours_old, 1),
            "is_simulated": is_simulated,
            "provenance_key": provenance_key,
            "confidence_grade": prov_meta["confidence_grade"],
            "warning_english": prov_meta["warning_en"],
            "warning_marathi": prov_meta["warning_mr"],
            "badge_color": prov_meta["badge_color"]
        }

    @classmethod
    def get_latest_vigor(cls, force_refresh: bool = False) -> Dict[str, Any]:
        cfg = cls.get_config()
        if not cfg["is_configured"]:
            return {
                "status": "success",
                "data": {
                    "is_configured": False,
                    "is_experimental": True,
                    "warning_english": "Plant Vigor RGB Sensor not configured.",
                    "warning_marathi": "वनस्पती विगोर RGB सेन्सर कॉन्फिगर केलेले नाही.",
                    "vigor_index_experimental": None,
                    "vigor_tier": None
                }
            }

        now = time.time()
        if not force_refresh and cls._cache_data and (now - cls._cache_timestamp) < 30:
            return cls._cache_data

        url = f"https://api.thingspeak.com/channels/{cfg['channel_id']}/feeds/last.json"
        if cfg["read_api_key"]:
            url += f"?api_key={cfg['read_api_key']}"

        try:
            req = urllib.request.Request(url, headers={"User-Agent": "AgriAssist-XAI/2.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                parsed = cls.parse_feed_entry(data, cfg)
                res = {"status": "success", "data": parsed}
                cls._cache_data = res
                cls._cache_timestamp = now
                return res
        except Exception as e:
            return {
                "status": "success",
                "data": {
                    "is_configured": True,
                    "is_experimental": True,
                    "error": f"Failed to connect to ThingSpeak: {str(e)}",
                    "vigor_index_experimental": None,
                    "vigor_tier": None,
                    "warning_english": "Sensor feed unreachable.",
                    "warning_marathi": "सेन्सर फीड संपर्कात नाही."
                }
            }
