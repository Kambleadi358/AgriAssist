"""
Crop Vocabulary Reconciliation Module for AgriAssist-XAI.
Provides unified mapping between Crop Recommendation labels, Yield Model categories,
Market Price commodity names, and Fertilizer/Cost reference categories.
"""

class CropVocabularyMapper:
    # Master mapping table
    # Canonical Name -> { Yield_Name, Market_Name, Cost_Name, Fert_Name }
    MAPPING = {
        "Arhar (Tur/Red Gram)(Whole)": {
            "canonical": "Arhar",
            "yield": "Arhar/Tur",
            "market": "Arhar (Tur/Red Gram)(Whole)",
            "cost": "Arhar (Tur)",
            "fert": "Arhar",
            "rec": "pigeonpeas"
        },
        "Cotton": {
            "canonical": "Cotton",
            "yield": "Cotton(lint)",
            "market": "Cotton",
            "cost": "Cotton",
            "fert": "Cotton",
            "rec": "cotton"
        },
        "Jowar(Sorghum)": {
            "canonical": "Jowar",
            "yield": "Jowar",
            "market": "Jowar(Sorghum)",
            "cost": "Jowar",
            "fert": "Jowar",
            "rec": "jowar"
        },
        "Soyabean": {
            "canonical": "Soyabean",
            "yield": "Soyabean",
            "market": "Soyabean",
            "cost": "Soyabean",
            "fert": "Soyabean",
            "rec": "soyabean"
        },
        "Wheat": {
            "canonical": "Wheat",
            "yield": "Wheat",
            "market": "Wheat",
            "cost": "Wheat",
            "fert": "Wheat",
            "rec": "wheat"
        }
    }

    # Reverse lookup from various raw strings
    ALIAS_MAP = {
        "arhar": "Arhar (Tur/Red Gram)(Whole)",
        "tur": "Arhar (Tur/Red Gram)(Whole)",
        "pigeonpeas": "Arhar (Tur/Red Gram)(Whole)",
        "arhar/tur": "Arhar (Tur/Red Gram)(Whole)",
        "cotton": "Cotton",
        "cotton(lint)": "Cotton",
        "jowar": "Jowar(Sorghum)",
        "sorghum": "Jowar(Sorghum)",
        "jowar(sorghum)": "Jowar(Sorghum)",
        "soyabean": "Soyabean",
        "soybean": "Soyabean",
        "wheat": "Wheat"
    }

    @classmethod
    def normalize(cls, crop_name: str) -> str:
        """Returns the canonical PRD market/production crop name."""
        if crop_name in cls.MAPPING:
            return crop_name
        lower = crop_name.strip().lower()
        if lower in cls.ALIAS_MAP:
            return cls.ALIAS_MAP[lower]
        return crop_name.strip().title()

    @classmethod
    def get_yield_crop_name(cls, crop_name: str) -> str:
        canonical = cls.normalize(crop_name)
        return cls.MAPPING.get(canonical, {}).get("yield", canonical)

    @classmethod
    def get_market_crop_name(cls, crop_name: str) -> str:
        canonical = cls.normalize(crop_name)
        return cls.MAPPING.get(canonical, {}).get("market", canonical)

    @classmethod
    def get_cost_crop_name(cls, crop_name: str) -> str:
        canonical = cls.normalize(crop_name)
        return cls.MAPPING.get(canonical, {}).get("cost", canonical)

    @classmethod
    def get_fert_crop_name(cls, crop_name: str) -> str:
        canonical = cls.normalize(crop_name)
        return cls.MAPPING.get(canonical, {}).get("fert", canonical)
