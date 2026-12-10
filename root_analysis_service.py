"""
Root Health Diagnostic Service using GY-33 TCS34725 RGB Color Sensor Telemetry.
Evaluates root discoloration patterns as a real-time proxy for overall crop health.
Grounded in optical reflection physics and threshold logic tree defined in root.txt.
"""
from typing import Dict, Any, Optional

class RootAnalysisService:
    def __init__(self, healthy_baseline_clear: int = 5000):
        self.healthy_baseline_clear = healthy_baseline_clear

    def evaluate_root_health(
        self,
        red: int = 240,
        green: int = 240,
        blue: int = 240,
        clear: int = 4800,
        baseline_clear: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Evaluates optical RGB reflectance data from GY-33 sensor against root health thresholds.
        """
        base_clear = baseline_clear if baseline_clear and baseline_clear > 0 else self.healthy_baseline_clear
        
        # Normalize 16-bit raw TCS34725 values (>255) to 8-bit (0-255) while preserving ratios
        raw_r, raw_g, raw_b = max(0, int(red)), max(0, int(green)), max(0, int(blue))
        max_rgb = max(raw_r, raw_g, raw_b)
        if max_rgb > 255:
            scale = 255.0 / max_rgb
            r = int(round(raw_r * scale))
            g = int(round(raw_g * scale))
            b = int(round(raw_b * scale))
        else:
            r, g, b = raw_r, raw_g, raw_b
        c = max(0, int(clear))

        # Hex code format
        hex_code = f"#{r:02X}{g:02X}{b:02X}"
        brightness_pct = round((c / base_clear) * 100, 1)

        # Logic Tree from root.txt
        # Condition A: Severe Light Absorption (Necrosis / Structural Decay)
        if c < (base_clear * 0.40):
            status_code = "CRITICAL_ALERT"
            health_grade_en = "Critical (Rot / Severe Decay)"
            health_grade_mr = "अत्यंत गंभीर (मूळ कुजणे / गंभीर ताण)"
            color_state_en = "Dark Brown / Necrotic Black (#3A2E2B)"
            color_state_mr = "गडद तपकिरी / काळा (पेशी क्षय)"
            status_text_en = "CRITICAL ALERT: Severe Root Rot or Advanced Dehydration Detected!"
            status_text_mr = "गंभीर इशारा: मुळांची अत्यंत कुज किंवा गंभीर पाण्याचा ताण आढळला!"
            diagnosis_en = "Total reflected light intensity dropped below 40% of baseline. High light absorption indicates root tissue necrosis, fungal rot, or acute desiccation."
            diagnosis_mr = "एकूण परावर्तित प्रकाश तीव्रता ४०% पेक्षा कमी झाली आहे. हे मुळांचे कुजणे किंवा सुकणे दर्शवते."
            remediation_en = "1. Flush hydroponic channel/agar medium immediately.\n2. Apply bio-fungicide drench (Trichoderma harzianum @ 5g/L).\n3. Check root zone oxygenation and ensure ambient temperature stays below 28°C."
            remediation_mr = "१. हायड्रोपोनिक/माध्यम त्वरित स्वच्छ करा.\n२. ट्रायकोडेमा हरझियानम (५ ग्रॅम/लीटर) बुरशीनाशकाची फवारणी करा.\n३. मुळांना ऑक्सिजन पुरवठा वाढवा."
            badge_color = "#dc2626"  # Red

        # Condition B: Wavelength Imbalance (Early Browning / Discoloration)
        elif r > (b * 1.5) and g > (b * 1.2):
            status_code = "WARNING_STRESS"
            health_grade_en = "Warning (Initial Stress / Browning)"
            health_grade_mr = "इशारा (सुरवातीचा ताण / पिवळसरपणा)"
            color_state_en = "Yellowish Brown / Discolored (#D4A373)"
            color_state_mr = "पिवळसर तपकिरी (रंग बदल)"
            status_text_en = "WARNING: Initial Crop Stress Detected. Roots are yellowing/browning."
            status_text_mr = "इशारा: पिकावर सुरुवातीचा ताण. मुळे पिवळी किंवा तपकिरी पडत आहेत."
            diagnosis_en = "Significant shift toward Red & Green wavelengths relative to Blue indicates loss of tissue hydration and early pigment breakdown."
            diagnosis_mr = "लाल आणि हिरव्या रंगाच्या प्रकाशाचे परावर्तन वाढले आहे, जे मुळांच्या ओलाव्याची कमतरता दर्शवते."
            remediation_en = "1. Regulate nutrient solution pH (maintain 5.8 - 6.5) and EC.\n2. Verify 5mm-10mm GY-33 sensor optical alignment and dark enclosure shield.\n3. Increase irrigation frequency."
            remediation_mr = "१. द्रवाचा pH (५.८ - ६.५) आणि EC नियंत्रित करा.\n२. सेन्सर अंतर ५-१० मिमी आणि डार्क बॉक्स तपासा.\n३. पाण्याचे नियोजन सुधारा."
            badge_color = "#d97706"  # Orange

        # Condition C: Uniform High Reflection (Healthy White Root)
        else:
            status_code = "NOMINAL_HEALTHY"
            health_grade_en = "Nominal (Healthy White Architecture)"
            health_grade_mr = "उत्कृष्ट (निरोगी पांढरी मुळे)"
            color_state_en = "Vibrant White / Ivory (#FAFAFA)"
            color_state_mr = "शुभ्र पांढरा (निरोगी मुळे)"
            status_text_en = "SYSTEM STATUS: Crop Health Nominal. Root architecture is white and healthy."
            status_text_mr = "प्रणाली स्थिती: पीक आरोग्य चांगले. मुळे निरोगी आणि पांढरी आहेत."
            diagnosis_en = "Balanced high-intensity Red, Green, and Blue reflectance with high Clear channel count confirming vibrant, actively growing root tissue."
            diagnosis_mr = "संतुलित RGB परावर्तन आणि जास्त तीव्रता निरोगी मुळे सिद्ध करते."
            remediation_en = "Maintain current nutrient solution regime and keep dark ambient shield closed to prevent photo-inhibition."
            remediation_mr = "सध्याचे पोषण आणि सावलीचे नियोजन असेच ठेवा."
            badge_color = "#15803d"  # Green

        return {
            "status_code": status_code,
            "hex_code": hex_code,
            "rgb": {"R": r, "G": g, "B": b, "clear": c},
            "baseline_clear": base_clear,
            "brightness_pct": brightness_pct,
            "health_grade_en": health_grade_en,
            "health_grade_mr": health_grade_mr,
            "color_state_en": color_state_en,
            "color_state_mr": color_state_mr,
            "status_text_en": status_text_en,
            "status_text_mr": status_text_mr,
            "diagnosis_en": diagnosis_en,
            "diagnosis_mr": diagnosis_mr,
            "remediation_en": remediation_en,
            "remediation_mr": remediation_mr,
            "badge_color": badge_color,
            "sensor_info": {
                "sensor_module": "GY-33 TCS34725 RGB Photodiode Matrix",
                "interface": "I2C / UART via ESP32 Microcontroller",
                "recommended_distance_mm": "5mm to 10mm",
                "ambient_shield_required": True
            }
        }

    def evaluate_from_thingspeak(
        self,
        force_refresh: bool = False,
        baseline_clear: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Fetches live TCS34725 RGB+Clear and NPK telemetry from ThingSpeak
        and evaluates root health + NPK-adjusted soil pH.
        """
        from soil_sensor_service import SoilSensorService

        sensor_data = SoilSensorService.fetch_latest_reading(force_refresh=force_refresh)
        raw = sensor_data.get("readings_raw") or {}
        has_tcs = all(k in raw for k in ("tcs_red", "tcs_green", "tcs_blue"))

        if sensor_data.get("status") not in ("valid", "stale") or not has_tcs:
            return {
                "status": sensor_data.get("status", "no_data"),
                "message": sensor_data.get("message", "Waiting for live TCS34725 telemetry from ThingSpeak."),
                "device_id": sensor_data.get("device_id"),
                "root_health": None,
                "soil_npk_ph": {
                    "readings_raw": raw,
                    "readings_converted_kg_ha": sensor_data.get("readings_converted_kg_ha", {}),
                    "ph_estimation": sensor_data.get("ph_estimation"),
                }
            }

        base_clear = baseline_clear if baseline_clear and baseline_clear > 0 else self.healthy_baseline_clear
        raw_r = float(raw["tcs_red"])
        raw_g = float(raw["tcs_green"])
        raw_b = float(raw["tcs_blue"])
        clear_estimated = "tcs_clear" not in raw or raw.get("tcs_clear") is None
        if not clear_estimated:
            clear_val = int(round(float(raw["tcs_clear"])))
        else:
            max_rgb = max(raw_r, raw_g, raw_b)
            if max_rgb > 255:
                clear_val = int(round(raw_r + raw_g + raw_b))
            else:
                clear_val = int(round(((raw_r + raw_g + raw_b) / 765.0) * base_clear))

        root_health = self.evaluate_root_health(
            red=int(round(raw_r)),
            green=int(round(raw_g)),
            blue=int(round(raw_b)),
            clear=clear_val,
            baseline_clear=baseline_clear
        )
        root_health["clear_estimated"] = clear_estimated
        return {
            "status": sensor_data.get("status"),
            "device_id": sensor_data.get("device_id"),
            "created_at_utc": sensor_data.get("created_at_utc"),
            "age_hours": sensor_data.get("age_hours"),
            "root_health": root_health,
            "soil_npk_ph": {
                "readings_raw": raw,
                "readings_converted_kg_ha": sensor_data.get("readings_converted_kg_ha", {}),
                "ph_estimation": sensor_data.get("ph_estimation"),
            }
        }
