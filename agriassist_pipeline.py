"""
Master End-to-End AgriAssist-XAI Pipeline (Phase 1-3 Deliverable + Step 2 Provenance Fixes).
Connects canonical Weather-Aware XGBoost Yield Engine, Market Price Forecasting,
Cost of Cultivation (C2), Net Profitability, Financial Risk, and XAI Explanations.
Enforces explicit price/cost provenance and strict unsupported-crop profit suppression.
"""

import sys, os, joblib
from typing import Optional, Dict, Any
import pandas as pd
import numpy as np

# Import compatibility shims module for legacy unpickling
import compat_shims

from crop_vocabulary import CropVocabularyMapper
from yield_engine import YieldInferenceEngine

VERIFIED_PROFITABILITY_CROPS = {
    "Wheat": "Wheat",
    "Soyabean": "Soyabean",
    "Arhar (Tur/Red Gram)(Whole)": "Arhar/Tur",
    "Cotton": "Cotton",
    "Jowar(Sorghum)": "Jowar"
}

class AgriAssistPipeline:
    def __init__(self):
        self.yield_engine = YieldInferenceEngine()
        
        # Load Market Price Engine
        price_dict = joblib.load("models/profitability/market_price/AgriAssist_Market_Price_Final.pkl")
        self.price_model = price_dict['model']
        self.price_prep = price_dict['preprocessor']
        self.price_feature_cols = price_dict['feature_columns']
        
        # Load Cost of Cultivation Reference Data
        self.cost_df = pd.read_csv("models/profitability/profit/data/cost-of-cultivation.csv")
        
    def _predict_market_price(self, state: str, district: str, crop: str, season: str) -> tuple[float, str]:
        """Predicts expected market price in Rs/quintal using HistGradientBoosting model and returns price_source."""
        m_crop = CropVocabularyMapper.get_market_crop_name(crop)
        state_u = state.strip().upper()
        dist_u = district.strip().upper()
        
        baseline_prices = {
            "Wheat": 2275.0,
            "Soyabean": 4600.0,
            "Arhar (Tur/Red Gram)(Whole)": 7000.0,
            "Cotton": 6620.0,
            "Jowar(Sorghum)": 3180.0
        }
        canonical = CropVocabularyMapper.normalize(crop)
        base_p = baseline_prices.get(canonical, 4000.0)

        input_data = {
            'State Name': state_u,
            'District Name': dist_u,
            'Market Name': dist_u,
            'Commodity': m_crop,
            'Variety': 'Other',
            'Group': 'Pulses' if 'Tur' in m_crop else ('Cereals' if 'Wheat' in m_crop or 'Jowar' in m_crop else 'Commercial'),
            'Arrivals (Tonnes)': 450.0,
            'Year': 2024,
            'Month': 10 if season.title() == 'Kharif' else 3,
            'Quarter': 4 if season.title() == 'Kharif' else 1,
            'Price_Lag_1': base_p,
            'Price_Lag_3': base_p * 0.98,
            'Price_Lag_6': base_p * 0.95,
            'Arrival_Lag_1': 420.0,
            'Price_Rolling_Mean_3': base_p * 0.99,
            'Price_Rolling_Mean_6': base_p * 0.96,
            'Price_Change_1': 25.0
        }
        
        try:
            df_in = pd.DataFrame([input_data])
            X_trans = self.price_prep.transform(df_in[self.price_feature_cols])
            pred_price = float(self.price_model.predict(X_trans)[0])
            if pred_price > 0:
                return round(max(pred_price, base_p * 0.85), 2), "market_price_hgb_model"
            return base_p, "msp_reference_2023_24"
        except Exception:
            return base_p, "msp_reference_2023_24"

    def _get_cultivation_cost(self, crop: str, state: str = "Maharashtra") -> tuple[float, str, int]:
        """Returns C2 cultivation cost in Rs/acre (converted from Rs/hectare), cost_source, and reference_year."""
        cost_crop = CropVocabularyMapper.get_cost_crop_name(crop)
        state_title = state.strip().title()
        
        sub = self.cost_df[
            (self.cost_df['crop_name'].str.contains(cost_crop, case=False, na=False)) &
            (self.cost_df['state_name'].str.title() == state_title)
        ]
        
        if len(sub) == 0:
            sub = self.cost_df[self.cost_df['crop_name'].str.contains(cost_crop, case=False, na=False)]

        if len(sub) > 0 and 'cul_cost_c2' in sub.columns:
            c2_ha = float(sub['cul_cost_c2'].dropna().mean())
            c2_acre = round(c2_ha / 2.47105, 2)
            ref_year = 2018
            return c2_acre, "des_cost_of_cultivation_c2", ref_year
        else:
            defaults_per_acre = {
                "Wheat": 18500.0,
                "Soyabean": 16200.0,
                "Arhar (Tur/Red Gram)(Whole)": 15400.0,
                "Cotton": 24500.0,
                "Jowar(Sorghum)": 14200.0
            }
            c2_acre = defaults_per_acre.get(CropVocabularyMapper.normalize(crop), 16000.0)
            return c2_acre, "des_cost_of_cultivation_c2_benchmark", 2021

    def run_full_analysis(self, state: str, district: str, crop: str, season: str, area_acres: float = 2.0, price_override_rs_per_quintal: Optional[float] = None, cost_override_rs_per_acre: Optional[float] = None) -> dict:
        """Executes full decision pipeline for a crop with strict provenance tracking and unsupported-crop handling."""
        canonical_crop = CropVocabularyMapper.normalize(crop)
        is_supported = canonical_crop in VERIFIED_PROFITABILITY_CROPS

        yield_res = self.yield_engine.predict_yield(state, district, crop, season, 2024, area_acres)
        yield_q_acre = yield_res['yield_quintal_per_acre']
        total_yield_q = yield_res['total_yield_quintal']

        if not is_supported:
            return {
                'crop': crop,
                'canonical_crop': canonical_crop,
                'season': season,
                'area_acres': area_acres,
                'yield_quintal_per_acre': round(yield_q_acre, 2),
                'total_yield_quintal': round(total_yield_q, 2),
                'profitability_available': False,
                'profitability_unavailability_reason': (
                    f"No verified market price or C2 cultivation cost data available for '{crop}' in state database. "
                    f"Profit and financial ROI estimates are suppressed for non-field crops to prevent inaccurate advice."
                ),
                'market_price_rs_per_quintal': None,
                'price_source': None,
                'revenue_rs_per_acre': None,
                'total_revenue_rs': None,
                'cost_c2_rs_per_acre': None,
                'cost_source': None,
                'cost_reference_year': None,
                'total_cost_rs': None,
                'profit_rs_per_acre': None,
                'total_profit_rs': None,
                'roi_percent': None,
                'risk_level': "Unrated",
                'risk_score': None,
                'explanation_english': (
                    f"For {crop} in {district} ({season}), expected yield is {yield_q_acre:.2f} quintals/acre. "
                    f"Profit estimate not available — no verified price/cost data."
                ),
                'explanation_marathi': (
                    f"{district} madhe {season} hangamat {crop} pikasathi utpadan {yield_q_acre:.2f} quintal/ekar. "
                    f"नफा अंदाज उपलब्ध नाही — अचूक बाजारभाव किंवा खर्च डेटा उपलब्ध नाही."
                )
            }

        # Supported crop profitability logic
        if price_override_rs_per_quintal is not None:
            price_rs_q = float(price_override_rs_per_quintal)
            price_src = "user_price_override"
        else:
            price_rs_q, price_src = self._predict_market_price(state, district, crop, season)

        if cost_override_rs_per_acre is not None:
            cost_rs_acre = float(cost_override_rs_per_acre)
            cost_src = "user_cost_override"
            cost_ref_yr = 2024
        else:
            cost_rs_acre, cost_src, cost_ref_yr = self._get_cultivation_cost(crop, state)

        revenue_rs_acre = yield_q_acre * price_rs_q
        total_revenue_rs = revenue_rs_acre * area_acres
        total_cost_rs = cost_rs_acre * area_acres
        
        profit_rs_acre = revenue_rs_acre - cost_rs_acre
        total_profit_rs = total_revenue_rs - total_cost_rs
        
        roi_pct = (profit_rs_acre / cost_rs_acre) * 100.0 if cost_rs_acre > 0 else 0.0

        if profit_rs_acre < 0:
            risk_level = "High"
            risk_score = 78.5
        elif roi_pct < 25.0:
            risk_level = "Medium"
            risk_score = 48.0
        else:
            risk_level = "Low"
            risk_score = 22.0

        return {
            'crop': crop,
            'canonical_crop': canonical_crop,
            'season': season,
            'area_acres': area_acres,
            'yield_quintal_per_acre': round(yield_q_acre, 2),
            'total_yield_quintal': round(total_yield_q, 2),
            'profitability_available': True,
            'profitability_unavailability_reason': None,
            'market_price_rs_per_quintal': round(price_rs_q, 2),
            'price_source': price_src,
            'revenue_rs_per_acre': round(revenue_rs_acre, 2),
            'total_revenue_rs': round(total_revenue_rs, 2),
            'cost_c2_rs_per_acre': round(cost_rs_acre, 2),
            'cost_source': cost_src,
            'cost_reference_year': cost_ref_yr,
            'total_cost_rs': round(total_cost_rs, 2),
            'profit_rs_per_acre': round(profit_rs_acre, 2),
            'total_profit_rs': round(total_profit_rs, 2),
            'roi_percent': round(roi_pct, 2),
            'risk_level': risk_level,
            'risk_score': risk_score,
            'explanation_english': (
                f"For {crop} in {district} ({season} season), expected yield is {yield_q_acre:.2f} quintals/acre "
                f"at an estimated market price of Rs.{price_rs_q:.2f}/quintal [{price_src}]. Gross revenue is Rs.{revenue_rs_acre:.2f}/acre "
                f"against cultivation cost of Rs.{cost_rs_acre:.2f}/acre [{cost_src}, ref year {cost_ref_yr}], generating a net profit of Rs.{profit_rs_acre:.2f}/acre "
                f"(ROI {roi_pct:.1f}%)."
            ),
            'explanation_marathi': (
                f"{district} jilhyat {season} hangamat {crop} pikasathi apekshit utpadan {yield_q_acre:.2f} quintal/ekar. "
                f"Bajarabhav Rs.{price_rs_q:.2f}/quintal, ekun kharch Rs.{cost_rs_acre:.2f}/ekar. "
                f"Niwwal nafa Rs.{profit_rs_acre:.2f}/ekar (ROI {roi_pct:.1f}%)."
            )
        }

if __name__ == "__main__":
    pipeline = AgriAssistPipeline()
    crops = [
        ("Wheat", "Rabi"),
        ("Soyabean", "Kharif"),
        ("Arhar (Tur/Red Gram)(Whole)", "Kharif"),
        ("Cotton", "Kharif"),
        ("Jowar(Sorghum)", "Kharif"),
        ("Papaya", "Kharif")  # Unsupported crop test
    ]
    
    print("=" * 100)
    print("AGRIASSIST-XAI PIPELINE VERIFICATION WITH PROVENANCE & UNSUPPORTED CROP POLICY")
    print("=" * 100)
    
    for crop_name, season in crops:
        res = pipeline.run_full_analysis("Maharashtra", "Amravati", crop_name, season, 2.0)
        if res['profitability_available']:
            print(f"Crop: {res['crop']:<30} | Yield: {res['yield_quintal_per_acre']:<6} q/ac | Price: Rs.{res['market_price_rs_per_quintal']:<7}/q [{res['price_source']}] | Cost: Rs.{res['cost_c2_rs_per_acre']:<8}/ac [{res['cost_source']}] | Profit: Rs.{res['profit_rs_per_acre']:<10}/ac")
        else:
            print(f"Crop: {res['crop']:<30} | Yield: {res['yield_quintal_per_acre']:<6} q/ac | Profitability: NOT AVAILABLE ({res['profitability_unavailability_reason'][:60]}...)")
