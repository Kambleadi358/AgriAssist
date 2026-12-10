"""
Backward-Compatibility Shims for AgriAssist-XAI Frozen Model Artifacts.

This module encapsulates all cross-version unpickling compatibility shims required 
to load legacy scikit-learn 1.6.1 model pickles inside modern scikit-learn runtimes.

Affected Models:
1. yield_prediction_random_forest.pkl (scikit-learn 1.6.1 ColumnTransformer)
2. AgriAssist_FINAL_Preprocessor.pkl (scikit-learn 1.6.1 ColumnTransformer)
3. AgriAssist_SOIL_Preprocessor.pkl (scikit-learn 1.6.1 ColumnTransformer)
4. AgriAssist_Market_Price_Final.pkl (scikit-learn 1.6.1 HistGradientBoosting _loss)
"""

import sys
import sklearn
import sklearn._loss
import sklearn.compose._column_transformer

def apply_compatibility_shims():
    """Applies all necessary module and attribute shims for loading frozen pickles."""
    # 1. Shim _RemainderColsList for ColumnTransformer unpickling
    if not hasattr(sklearn.compose._column_transformer, '_RemainderColsList'):
        class _RemainderColsList(list):
            """Legacy scikit-learn 1.6.1 remainder column list placeholder."""
            pass
        sklearn.compose._column_transformer._RemainderColsList = _RemainderColsList

    # 2. Shim _loss module and CyHalfSquaredError for HistGradientBoostingRegressor
    if '_loss' not in sys.modules:
        sys.modules['_loss'] = sklearn._loss
    if not hasattr(sklearn._loss, 'CyHalfSquaredError'):
        sklearn._loss.CyHalfSquaredError = sklearn._loss.HalfSquaredError

# Auto-apply shims when this module is imported
apply_compatibility_shims()
