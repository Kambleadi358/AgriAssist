"""
Fake ThingSpeak Mock Feed Generator for AgriAssist-XAI Step 6.8 Testing.
Produces ThingSpeak-shaped JSON feeds with configurable N-P-K, pH, humidity, timestamps, and entry_ids.
Enforces that simulated readings carry provenance 'simulated' and cannot be used for calibration pairs.
"""

import time, datetime

def generate_fake_thingspeak_feed(
    N: float = 40.0,
    P: float = 25.0,
    K: float = 30.0,
    pH: float = 6.8,
    soil_moisture: float = 45.0,
    air_humidity: float = 65.0,
    entry_id: str = "SIM-9999",
    is_stale: bool = False,
    is_out_of_range: bool = False
) -> dict:
    if is_stale:
        # Timestamp from 48 hours ago
        dt = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=48)
    else:
        dt = datetime.datetime.now(datetime.timezone.utc)

    if is_out_of_range:
        N = 9999.0  # Absurd physically impossible N

    return {
        "channel": {
            "id": 1234567,
            "name": "AgriAssist-Simulated-Soil-Station",
            "latitude": "20.9320",
            "longitude": "77.7523"
        },
        "created_at": dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "entry_id": entry_id,
        "simulated": True,
        "field1": str(N),
        "field2": str(P),
        "field3": str(K),
        "field4": str(pH),
        "field5": str(soil_moisture),
        "field6": str(air_humidity)
    }
