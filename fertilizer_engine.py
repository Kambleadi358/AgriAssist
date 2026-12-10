"""
Fertilizer Intelligence Engine for AgriAssist-XAI (FR-07, Gap 4).
Maintains two explicitly separate, complementary capabilities:
1. Agronomic Nutrient Recommendation (NPK advice & fertilizer formulation)
2. Financial Fertilizer Cost Reference (survey benchmark expenses per acre)
"""

import os, pandas as pd
from crop_vocabulary import CropVocabularyMapper

class FertilizerEngine:
    def __init__(self, data_dir: str = "models/fertilizer/data"):
        self.ref_path = os.path.join(data_dir, "crop_nutrient_requirements.csv")
        self.cost_path = os.path.join(data_dir, "AgriAssist_Fertilizer_Area_Cost.csv")
        
        self.ref_df = pd.read_csv(self.ref_path) if os.path.exists(self.ref_path) else None
        self.cost_df = pd.read_csv(self.cost_path) if os.path.exists(self.cost_path) else None

    def get_agronomic_recommendation(self, crop: str, N: float = None, P: float = None, K: float = None) -> dict:
        """
        Returns agronomic N-P-K recommendation and recommended fertilizer dosage.
        Target N-P-K requirements and citations are loaded directly from crop_nutrient_requirements.csv.
        If N/P/K are omitted, provides standard agricultural university blanket recommendations.
        If N/P/K are provided, computes soil-test-targeted dosing.
        """
        f_crop = CropVocabularyMapper.get_fert_crop_name(crop)
        has_soil_test = (N is not None and P is not None and K is not None)
        
        target = {"N": 30.0, "P": 20.0, "K": 15.0}
        rec_source = "ICAR Package of Practices (General Regional Baseline)"
        
        if self.ref_df is not None:
            sub = self.ref_df[self.ref_df['Crop'].str.contains(f_crop, case=False, na=False)]
            if len(sub) > 0:
                row = sub.iloc[0]
                target = {
                    "N": round(float(row['N_kg_per_acre']), 1),
                    "P": round(float(row['P2O5_kg_per_acre']), 1),
                    "K": round(float(row['K2O_kg_per_acre']), 1)
                }
                rec_source = f"{row['Source']} ({row['Condition']})"
        
        if has_soil_test:
            dosage_basis = "soil_test_adjusted"
            confidence_warning = None
            req_N = max(0.0, target["N"] - (float(N) * 0.2))
            req_P = max(0.0, target["P"] - (float(P) * 0.2))
            req_K = max(0.0, target["K"] - (float(K) * 0.2))
        else:
            dosage_basis = "standard_blanket_recommendation"
            confidence_warning = (
                "No soil test values provided. Dosages reflect standard full-rate agricultural university "
                "recommendations for this crop. Soil-test-targeted dosing requires laboratory N-P-K readings."
            )
            req_N = target["N"]
            req_P = target["P"]
            req_K = target["K"]

        # Recommended fertilizer formulations per acre
        # DAP (18:46:0) supplies P and some N; Urea (46% N) supplies remaining N; MOP (60% K) supplies K
        dap_kg = round(req_P / 0.46, 1)
        n_from_dap = dap_kg * 0.18
        rem_n = max(0.0, req_N - n_from_dap)
        urea_kg = round(rem_n / 0.46, 1)
        mop_kg = round(req_K / 0.60, 1)

        return {
            "crop": crop,
            "fertilizer_engine_type": "agronomic_nutrient_advice",
            "dosage_basis": dosage_basis,
            "recommendation_source": rec_source,
            "confidence_warning": confidence_warning,
            "target_npk_per_acre_kg": target,
            "recommended_dosage_per_acre": {
                "Urea_kg": urea_kg,
                "DAP_kg": dap_kg,
                "MOP_kg": mop_kg
            },
            "application_timing_english": "Apply 50% Urea + full DAP & MOP at basal sowing. Apply remaining 50% Urea at 30 days after sowing.",
            "application_timing_marathi": "पेरणीवेळी ५०% युरिया + संपूर्ण डीएपी आणि एमओपी द्या. उर्वरित ५०% युरिया पेरणीनंतर ३० दिवसांनी द्या."
        }

    def get_financial_cost(self, crop: str, area_acres: float = 1.0) -> dict:
        """Returns benchmark financial fertilizer cost reference per acre and total area."""
        f_crop = CropVocabularyMapper.get_fert_crop_name(crop)
        
        cost_per_acre = 1850.0
        if self.cost_df is not None:
            sub = self.cost_df[self.cost_df['crop'].str.contains(f_crop, case=False, na=False)]
            if len(sub) > 0:
                cost_per_acre = float(sub.iloc[0]['fertilizer_cost_rs_per_acre'])

        total_cost = round(cost_per_acre * area_acres, 2)

        return {
            "crop": crop,
            "fertilizer_engine_type": "financial_cost_reference",
            "area_acres": area_acres,
            "fertilizer_cost_rs_per_acre": round(cost_per_acre, 2),
            "total_fertilizer_cost_rs": total_cost,
            "reference_year": 2024,
            "reference_state": "Maharashtra"
        }
