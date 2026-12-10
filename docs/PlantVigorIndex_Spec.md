# Plant Vigor Index (RGB Proxy) — Module Specification

## 1. Executive Summary & Hardware Architecture

The **Plant Vigor Index (RGB Proxy)** module processes raw RGB (+ clear/lux) optical sensor channels to estimate canopy greenness and relative vegetation vigor.

- **Hardware Configuration:** **Single GY-33 color sensor module** (onboard TCS34725 optical sensor with white illumination LED and MCU).
- **Design Philosophy:** **Cheapest-possible field prototype** utilizing a single sensor module without supplementary spectral bands, NIR sensors, or multispectral arrays.
- **Agronomic Status:** Strictly an **experimental, unvalidated optical prototype** designed for indicative optical scanning. It does **not** provide clinical or diagnostic root disease confirmation.

---

## 2. Mathematical Formulation

Vegetation canopy reflection exhibits high green intensity relative to red (chlorophyll absorption) and blue bands. We compute the **Excess Green Index (ExG)**:

$$\text{ExG} = 2G - R - B$$

Where:
- $R$: Red channel intensity ($0 - 255$)
- $G$: Green channel intensity ($0 - 255$)
- $B$: Blue channel intensity ($0 - 255$)

### Normalization to 0–100 Scale

The Excess Green Index is mapped to a normalized **Vigor Score ($0 - 100$)**:

$$\text{Vigor Index} = \text{clamp}\left( \frac{\text{ExG} + 50}{200} \times 100, 0, 100 \right)$$

---

## 3. 3-Tier Vigor Classification

The normalized Vigor Score ($0 - 100$) is classified into three operational vigor tiers:

| Vigor Tier | Score Range | Description & Agronomic Interpretation |
| :--- | :--- | :--- |
| **GOOD** | $70 - 100$ | Healthy canopy / high greenness; robust chlorophyll reflection. |
| **MODERATE** | $40 - 69$ | Early stress / moderate greenness; potential nutrient deficiency or moisture stress. |
| **BAD** | $0 - 39$ | Severe stress / chlorosis / discoloration / necrosis; urgent inspection required. |

---

## 4. Worked Numeric Example

Given raw GY-33 RGB optical readings:
- $R = 120$
- $G = 160$
- $B = 90$

### Step 1: Compute Excess Green ($\text{ExG}$)
$$\text{ExG} = 2(160) - 120 - 90 = 320 - 210 = 110$$

### Step 2: Compute Normalized Vigor Score
$$\text{Vigor Score} = \text{clamp}\left( \frac{110 + 50}{200} \times 100, 0, 100 \right) = \frac{160}{200} \times 100 = 80.0$$

### Step 3: Classify Vigor Tier
$$\text{Score} = 80.0 \ge 70 \implies \mathbf{GOOD}$$

**Result:** `Vigor Score: 80.0 / 100` | `Tier: GOOD (Healthy Canopy Greenness)`

---

## 5. Known Limitations & Disclaimers

1. **Ambient Lighting Sensitivity:** Readings are sensitive to ambient lighting conditions; comparability requires consistent daylight conditions across readings. This is an indicative proxy, not a validated diagnostic.
2. **No Direct Correlation to Crop Yield:** Vigor score reflects optical surface greenness only, NOT subsurface root architecture, soil nutrient availability, or expected harvest yield.
3. **Strict Zero Interference with Core Models:** Plant Vigor readings are strictly informational and **never** blended into XGBoost yield predictions, cost of cultivation (C2), market price regressions, or fertilizer recommendation engines.

---

## 6. Provenance & Experimental Constraints

The 3-tier output and underlying scores are subject to strict telemetry integrity rules:
- **Mandatory Flag:** Every API response carrying a Plant Vigor reading contains `is_experimental: true`.
- **UI Warnings:** Explicit, un-dismissible warning banners in English and Marathi accompany all vigor displays.
- **Simulated Data Provenance:** When demo presets or simulated ThingSpeak feeds are parsed, the `confidence_grade` is locked to `SIMULATED_VIGOR_DATA` with visible purple badging (`⚗️ SIMULATED DATA — NOT REAL FIELD READINGS`).
