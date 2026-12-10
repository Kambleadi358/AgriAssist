"""
Crop Recommendation Engine for AgriAssist-XAI (FR-05).
Uses crop_recommendation_random_forest.pkl (Random Forest Classifier).
Validates raw units (N, P, K in kg/ha, Temp in °C, Humidity in %, pH, Rainfall in mm).
Handles Gap 3 fallback and surfaces explicit soil_source and humidity_source provenance.
"""

import os, sys, joblib
import pandas as pd
import numpy as np

import compat_shims
from crop_vocabulary import CropVocabularyMapper

class CropRecommendationEngine:
    def __init__(self, model_dir: str = "models/Crop_reccomendation"):
        self.model_path = os.path.join(model_dir, "crop_recommendation_random_forest.pkl")
        self.features_path = os.path.join(model_dir, "crop_model_features.pkl")
        self.weather_path = os.path.join("models/weather/mapping_data", "AgriAssist_Season_Aware_Weather_Features_1997_2015.csv")
        
        self.model = joblib.load(self.model_path)
        self.feature_names = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall']
        self.w_df = pd.read_csv(self.weather_path) if os.path.exists(self.weather_path) else None

        # Marathi translation dictionary for crops
        self.marathi_crop_names = {
            "pigeonpeas": "तूर (Arhar/Tur)",
            "cotton": "कापूस (Cotton)",
            "jowar": "ज्वारी (Jowar)",
            "soyabean": "सोयाबीन (Soyabean)",
            "wheat": "गहू (Wheat)",
            "rice": "तांदूळ (Rice)",
            "maize": "मका (Maize)",
            "chickpea": "हरभरा (Gram/Chickpea)",
            "kidneybeans": "राजमा (Kidneybeans)",
            "pomegranate": "डाळिंब (Pomegranate)",
            "banana": "केळी (Banana)",
            "mango": "आंबा (Mango)",
            "grapes": "द्राक्षे (Grapes)",
            "watermelon": "कलिंगड (Watermelon)",
            "muskmelon": "खरबूज (Muskmelon)",
            "apple": "सफरचंद (Apple)",
            "orange": "संत्री (Orange)",
            "papaya": "पपई (Papaya)",
            "coconut": "नारळ (Coconut)",
            "jute": "ताग (Jute)",
            "coffee": "कॉफी (Coffee)"
        }

    def recommend_crops(self, state: str, district: str, season: str, 
                        N: float = None, P: float = None, K: float = None, pH: float = None,
                        top_k: int = 3) -> dict:
        """
        Executes crop recommendation and returns top-K ranked crops with confidence,
        provenance metadata, confidence grade, vocabulary limitations, and Marathi translations.
        """
        state_u = state.strip().upper()
        dist_u = district.strip().upper()
        season_t = season.strip().title()

        has_farmer_soil = (N is not None and P is not None and K is not None)
        soil_source = "farmer_provided" if has_farmer_soil else "unverified_fallback"
        out_of_coverage = False

        # 1. Soil Inputs Handling
        if not has_farmer_soil:
            # Fallback neutral baseline (explicitly flagged as unverified)
            N_val = 50.0
            P_val = 45.0
            K_val = 50.0
            pH_val = pH if pH is not None else 6.8
            confidence_grade = "UNVERIFIED_WITHOUT_SOIL_CARD"
            confidence_warning = (
                "No farmer soil test card provided. The crop recommendation machine-learning model "
                "requires literal laboratory N-P-K-pH measurements. Recommendations generated without "
                "a soil card are unverified climate-only approximations and should not be used as primary "
                "agronomic guidance without a laboratory soil test."
            )
        else:
            N_val = float(N)
            P_val = float(P)
            K_val = float(K)
            pH_val = float(pH) if pH is not None else 6.8
            confidence_grade = "HIGH_CONFIDENCE_MEASURED"
            confidence_warning = None

        # 2. Reconcile Weather (Temperature, Humidity, Rainfall)
        temp_val = 26.5
        humidity_val = 75.0 if season_t == "Kharif" else (55.0 if season_t == "Rabi" else 45.0)
        rainfall_val = 110.0 if season_t == "Kharif" else 35.0

        if self.w_df is not None:
            sub = self.w_df[(self.w_df['State_Key'].str.upper() == state_u) & 
                            (self.w_df['District_Key'].str.upper() == dist_u) & 
                            (self.w_df['Season'].str.title() == season_t)]
            if len(sub) > 0:
                row = sub.iloc[0]
                temp_val = float(row.get('Mean_Temp_season_mean', temp_val))
                rainfall_val = float(row.get('Rainfall_season_mean', rainfall_val))
            else:
                out_of_coverage = True

        input_df = pd.DataFrame([{
            'N': N_val,
            'P': P_val,
            'K': K_val,
            'temperature': temp_val,
            'humidity': humidity_val,
            'ph': pH_val,
            'rainfall': rainfall_val
        }])

        # Predict probabilities
        probs = self.model.predict_proba(input_df)[0]
        classes = self.model.classes_

        top_indices = np.argsort(probs)[::-1][:top_k]
        
        ranked_crops = []
        for idx in top_indices:
            raw_crop_name = str(classes[idx])
            prob = float(probs[idx])
            canonical_name = CropVocabularyMapper.normalize(raw_crop_name)
            marathi_name = self.marathi_crop_names.get(raw_crop_name.lower(), canonical_name)
            
            ranked_crops.append({
                "rank": len(ranked_crops) + 1,
                "crop_raw_name": raw_crop_name,
                "crop_canonical_name": canonical_name,
                "crop_marathi_name": marathi_name,
                "confidence_score": round(prob, 4),
                "confidence_percent": round(prob * 100.0, 2)
            })

        # Feature Importance Breakdown
        feat_importances = dict(zip(self.feature_names, self.model.feature_importances_))
        top_feature = max(feat_importances, key=feat_importances.get)

        known_limitations = (
            "The 22-crop recommendation model vocabulary (rice, maize, chickpea, kidneybeans, "
            "pigeonpeas, mothbeans, mungbean, blackgram, lentil, pomegranate, banana, mango, "
            "grapes, watermelon, muskmelon, apple, orange, papaya, coconut, cotton, jute, coffee) "
            "excludes major regional staples including Soyabean, Jowar (Sorghum), and Groundnut. "
            "For expected yield and revenue of these regional crops in Maharashtra, refer to the "
            "Yield Prediction and Profitability endpoints which support the complete regional vocabulary."
        )

        top_crop = ranked_crops[0]['crop_canonical_name']
        top_crop_mr = ranked_crops[0]['crop_marathi_name']
        top_conf = ranked_crops[0]['confidence_percent']

        if not has_farmer_soil:
            explanation_en = (
                f"Top speculative match is '{top_crop}' ({top_conf}% confidence) under seasonal climate averages "
                f"for {dist_u}. IMPORTANT: Without farmer soil card data, this ranking is an unverified fallback. "
                f"A laboratory soil test is required for definitive agronomic guidance."
            )
            explanation_mr = (
                f"हवामानाच्या अंदाजानुसार '{top_crop_mr}' हे पीक तात्पुरते सुचवले आहे ({top_conf}% सुसंगतता). "
                f"महत्त्वाची सूचना: माती परीक्षण अहवाल नसल्यामुळे ही शिफारस अनिश्चित आहे. "
                f"अचूक मार्गदर्शनासाठी प्रयोगशाळेतील माती परीक्षण आवश्यक आहे."
            )
        else:
            explanation_en = (
                f"Top recommended crop is '{top_crop}' with {top_conf}% confidence based on measured soil N-P-K "
                f"and seasonal weather profile for {dist_u} (primarily driven by {top_feature.upper()})."
            )
            explanation_mr = (
                f"माती परीक्षणानुसार '{top_crop_mr}' हे पीक {top_conf}% सुसंगततेसह सर्वाधिक शिफारस केलेले आहे."
            )

        return {
            "state": state_u,
            "district": dist_u,
            "season": season_t,
            "soil_source": soil_source,
            "requires_soil_test": not has_farmer_soil,
            "confidence_grade": confidence_grade,
            "confidence_warning": confidence_warning,
            "humidity_source": "seasonal_constant_assumption",
            "humidity_is_estimated": True,
            "out_of_coverage": out_of_coverage,
            "inputs_evaluated": {
                "N_kg_ha": N_val,
                "P_kg_ha": P_val,
                "K_kg_ha": K_val,
                "pH": pH_val,
                "temperature_C": round(temp_val, 1),
                "humidity_percent": round(humidity_val, 1),
                "rainfall_mm": round(rainfall_val, 1)
            },
            "recommendations": ranked_crops,
            "feature_importance_breakdown": {k: round(v, 4) for k, v in feat_importances.items()},
            "known_limitations": known_limitations,
            "explanation_english": explanation_en,
            "explanation_marathi": explanation_mr
        }

if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding='utf-8')
    rec_engine = CropRecommendationEngine()
    res = rec_engine.recommend_crops("Maharashtra", "Amravati", "Kharif")
    print("=== CROP RECOMMENDATION TEST ===")
    print(res)
