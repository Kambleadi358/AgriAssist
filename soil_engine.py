"""
Soil Intelligence Engine for AgriAssist-XAI.
Provides Soil Health Score, Soil Quality Index, and Region-Aware Suggestions (FR-04).
"""

import os, pandas as pd

class SoilEngine:
    def __init__(self, data_dir: str = "models/soil"):
        self.idx_path = os.path.join(data_dir, "district_soil_index.csv")
        self.state_idx_path = os.path.join(data_dir, "state_soil_index.csv")
        self.prof_path = os.path.join(data_dir, "soil_profile_processed.csv")
        
        self.district_idx = pd.read_csv(self.idx_path) if os.path.exists(self.idx_path) else None
        self.state_idx = pd.read_csv(self.state_idx_path) if os.path.exists(self.state_idx_path) else None

    def analyze_soil(self, state: str, district: str, N: float = None, P: float = None, K: float = None, pH: float = None) -> dict:
        """Analyzes soil parameters or district profile."""
        state_u = state.strip().title()
        dist_u = district.strip().title()
        
        has_farmer_soil = (N is not None and P is not None and K is not None)
        soil_source = "farmer_provided" if has_farmer_soil else "district_soil_index_aggregate"
        out_of_coverage = False

        # Lookup district baseline score
        sqi = 72.5
        q_class = "Medium"
        if self.district_idx is not None:
            sub = self.district_idx[(self.district_idx['state_name'].str.title() == state_u) & 
                                    (self.district_idx['district_name'].str.title() == dist_u)]
            if len(sub) > 0:
                sqi = float(sub.iloc[0]['Soil_Quality_Index'])
                q_class = str(sub.iloc[0]['Quality_Class'])
            else:
                out_of_coverage = True

        # Calculate dynamic score if farmer provided inputs
        if has_farmer_soil:
            # Baseline scoring around optimal ranges: N (50-100), P (30-60), K (40-100), pH (6.0-7.5)
            n_score = 100 if 40 <= N <= 120 else (70 if 20 <= N < 40 else 50)
            p_score = 100 if 30 <= P <= 75 else (70 if 15 <= P < 30 else 50)
            k_score = 100 if 40 <= K <= 120 else (70 if 20 <= K < 40 else 50)
            ph_val = pH if pH is not None else 6.8
            ph_score = 100 if 6.0 <= ph_val <= 7.5 else (70 if 5.5 <= ph_val < 6.0 or 7.5 < ph_val <= 8.0 else 40)
            
            sqi = round((n_score * 0.3) + (p_score * 0.25) + (k_score * 0.25) + (ph_score * 0.2), 2)
            q_class = "High" if sqi >= 80 else ("Medium" if sqi >= 60 else "Low")
            inputs_analyzed = {
                "N_kg_ha": float(N),
                "P_kg_ha": float(P),
                "K_kg_ha": float(K),
                "pH": float(pH) if pH is not None else None
            }
            confidence_grade = "FARM_SPECIFIC_MEASUREMENT"
            confidence_warning = None
        else:
            inputs_analyzed = None
            confidence_grade = "DISTRICT_AGGREGATE"
            confidence_warning = (
                "Evaluated using district-level aggregated Soil Quality Index (SQI) from the national "
                "Soil Health Card database. Individual farm soil test values were not provided."
            )

        # Generate soil improvement suggestions
        suggestions_en = []
        suggestions_mr = []
        if pH is not None and pH < 6.0:
            suggestions_en.append("Apply agricultural lime (calcium carbonate) to reduce soil acidity.")
            suggestions_mr.append("जमिनीचा आम्लधर्मीपणा कमी करण्यासाठी कृषी चुना वापरा.")
        elif pH is not None and pH > 8.0:
            suggestions_en.append("Apply gypsum to ameliorate soil alkalinity.")
            suggestions_mr.append("जमिनीचा क्षारधर्मीपणा कमी करण्यासाठी जिप्सम वापरा.")
        
        if N is not None and N < 40:
            suggestions_en.append("Nitrogen content is low. Incorporate organic compost or bio-fertilizers.")
            suggestions_mr.append("नत्राचे प्रमाण कमी आहे. सेंद्रिय खत किंवा जिवाणू खतांचा वापर करा.")
            
        if len(suggestions_en) == 0:
            suggestions_en.append("Maintain current organic manure application to preserve soil quality.")
            suggestions_mr.append("मातीची गुणवत्ता टिकवून ठेवण्यासाठी शेणखत किंवा कंपोस्ट खत चालू ठेवा.")

        return {
            "state": state_u,
            "district": dist_u,
            "soil_source": soil_source,
            "confidence_grade": confidence_grade,
            "confidence_warning": confidence_warning,
            "out_of_coverage": out_of_coverage,
            "soil_quality_index": round(sqi, 2),
            "quality_class": q_class,
            "inputs_analyzed": inputs_analyzed,
            "suggestions_english": suggestions_en,
            "suggestions_marathi": suggestions_mr
        }
