AgriAssist-F — Fertilizer Cost XAI
==================================

STATUS
------
FINAL / FROZEN

PURPOSE
-------
Historical fertilizer cost reference,
area-level cost estimation,
deterministic sensitivity analysis,
crop comparison and explainability.

METHOD
------
Historical cost dataset
Historical fertilizer-cost reference
Deterministic formulas
No fertilizer ML model

TARGET CROPS
------------
Arhar (Tur/Red Gram)(Whole)
Cotton
Jowar(Sorghum)
Soyabean
Wheat

IMPORTANT
---------
This package is NOT a future fertilizer-price forecasting model.

The fertilizer cost reference is historical.
Actual farmer expenditure may differ.

No yield effect is inferred from fertilizer cost.

INTEGRATION
-----------
The fertilizer cost is a component of cultivation cost.
It can be integrated into the final profitability engine
without modifying the frozen yield or market models.

COMPATIBILITY
-------------
Package contains portable JSON and CSV artifacts.
No Colab runtime path is required by the exported data.