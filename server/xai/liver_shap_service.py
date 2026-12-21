"""Persistent JSON-lines TreeSHAP worker for the liver XGBoost model."""
import json
import sys
from pathlib import Path

import numpy as np
import shap
import xgboost as xgb


ROOT = Path(__file__).resolve().parents[1]
METADATA = json.loads((ROOT / "liver-xgboost-model.json").read_text(encoding="utf-8"))
FEATURES = METADATA["featureColumns"]
MODEL = xgb.XGBClassifier()
MODEL.load_model(ROOT / METADATA.get("nativeModel", "liver-xgboost-native.ubj"))
EXPLAINER = shap.TreeExplainer(
    MODEL,
    feature_perturbation="tree_path_dependent",
    model_output="raw",
)
print(json.dumps({"type": "ready"}), flush=True)

LABELS = {
    "age": "Age",
    "totalBilirubin": "Total bilirubin",
    "directBilirubin": "Direct bilirubin",
    "alkalinePhosphatase": "Alkaline phosphatase",
    "alanineAminotransferase": "ALT",
    "aspartateAminotransferase": "AST",
    "totalProteins": "Total proteins",
    "albumin": "Albumin",
    "albuminGlobulinRatio": "Albumin/globulin ratio",
    "indirectBilirubin": "Indirect bilirubin (derived)",
    "globulin": "Globulin (derived)",
    "astAltRatio": "AST/ALT ratio (derived)",
    "albuminProteinFraction": "Albumin/protein fraction (derived)",
    "gender_female": "Gender: female",
    "gender_male": "Gender: male",
}


def explain(message):
    encoded = message["features"]
    row = np.asarray([[float(encoded[name]) for name in FEATURES]], dtype=float)
    model_score = float(MODEL.predict_proba(row)[0, 1])
    values = np.asarray(EXPLAINER.shap_values(row))
    if values.ndim == 3:
        values = values[:, :, 1]
    values = values[0]
    base_value = float(np.asarray(EXPLAINER.expected_value).reshape(-1)[0])
    reconstructed_score = 1.0 / (1.0 + np.exp(-(base_value + float(values.sum()))))
    if not np.isclose(reconstructed_score, model_score, atol=1e-5):
        raise RuntimeError("TreeSHAP additivity check failed for the patient prediction.")
    contributors = [
        {
            "feature": name,
            "displayName": LABELS.get(name, name),
            "value": encoded[name],
            "shapValue": round(float(value), 8),
            "direction": "increases_prediction" if value >= 0 else "decreases_prediction",
        }
        for name, value in zip(FEATURES, values)
    ]
    contributors.sort(key=lambda item: abs(item["shapValue"]), reverse=True)
    limit = max(1, min(int(message.get("limit", 5)), len(contributors)))
    return {
        "status": "available",
        "outputSpace": "raw_margin_log_odds",
        "baseValue": round(base_value, 8),
        "modelScore": model_score,
        "contributors": contributors[:limit],
        "note": "SHAP values explain movement in the model's raw log-odds margin; they are not percentage-point changes or medical causes.",
    }


for line in sys.stdin:
    try:
        message = json.loads(line)
        result = explain(message)
        print(json.dumps({"id": message.get("id"), "result": result}), flush=True)
    except Exception as error:  # Keep the worker alive after a malformed request.
        print(json.dumps({"id": locals().get("message", {}).get("id"), "error": str(error)}), flush=True)
