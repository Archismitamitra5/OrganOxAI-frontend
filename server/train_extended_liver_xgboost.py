"""Train and export the deduplicated extended liver XGBoost model."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import shap
from sklearn.metrics import accuracy_score, balanced_accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold, cross_val_predict, train_test_split
from xgboost import XGBClassifier

COLUMNS = ["age", "gender", "totalBilirubin", "directBilirubin", "alkalinePhosphatase", "alanineAminotransferase", "aspartateAminotransferase", "totalProteins", "albumin", "albuminGlobulinRatio", "selector"]
NUMERIC = [column for column in COLUMNS if column not in {"gender", "selector"}]
GRID = {
    "n_estimators": [40, 70, 100, 130], "max_depth": [1, 2],
    "learning_rate": [0.02, 0.035, 0.05], "min_child_weight": [10, 20, 40],
    "gamma": [1.5, 3.0, 5.0], "subsample": [0.6, 0.7, 0.8],
    "colsample_bytree": [0.6, 0.7, 0.8], "reg_alpha": [1.5, 3.0, 6.0],
    "reg_lambda": [20.0, 40.0, 80.0],
}


def encode(frame, expected=None):
    data = frame[NUMERIC].astype(float).copy()
    data["indirectBilirubin"] = (data.totalBilirubin - data.directBilirubin).clip(lower=0)
    data["globulin"] = (data.totalProteins - data.albumin).clip(lower=0.01)
    data["astAltRatio"] = data.aspartateAminotransferase / data.alanineAminotransferase.clip(lower=1)
    data["albuminProteinFraction"] = data.albumin / data.totalProteins.clip(lower=0.1)
    data = pd.concat([data, pd.get_dummies(frame.gender.str.lower(), prefix="gender", dtype=float)], axis=1)
    return data if expected is None else data.reindex(columns=expected, fill_value=0)


def classifier(**parameters):
    return XGBClassifier(objective="binary:logistic", eval_metric="logloss", tree_method="hist", random_state=42, n_jobs=1, base_score=0.5, **parameters)


def metrics(labels, probability, threshold):
    prediction = (probability >= threshold).astype(int)
    return {
        "accuracy": round(float(accuracy_score(labels, prediction)), 4),
        "balancedAccuracy": round(float(balanced_accuracy_score(labels, prediction)), 4),
        "f1": round(float(f1_score(labels, prediction)), 4),
        "precision": round(float(precision_score(labels, prediction)), 4),
        "sensitivity": round(float(recall_score(labels, prediction)), 4),
        "specificity": round(float(recall_score(labels, prediction, pos_label=0)), 4),
        "rocAuc": round(float(roc_auc_score(labels, probability)), 4),
    }


def main():
    root = Path(__file__).resolve().parents[1]
    extended = pd.read_csv(root / "data/liver/extended_liver_mean_imputed_deduplicated.csv")
    extended = extended[COLUMNS].drop_duplicates().reset_index(drop=True)
    development = extended

    x = encode(development)
    y = (development.selector.astype(int) == 1).astype(int).to_numpy()
    indices = np.arange(len(development))
    train_indices, test_indices = train_test_split(indices, test_size=0.15, random_state=42, stratify=y)
    train_x, test_x = x.iloc[train_indices], x.iloc[test_indices]
    train_y, test_y = y[train_indices], y[test_indices]

    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=73)
    search = RandomizedSearchCV(classifier(), GRID, n_iter=36, scoring="balanced_accuracy", cv=folds, random_state=97, n_jobs=1, refit=True)
    search.fit(train_x, train_y)
    parameters = search.best_params_
    oof = cross_val_predict(classifier(**parameters), train_x, train_y, cv=folds, method="predict_proba", n_jobs=1)[:, 1]
    candidates = np.linspace(0.2, 0.8, 121)
    threshold = float(max(candidates, key=lambda value: balanced_accuracy_score(train_y, oof >= value)))

    fitted = classifier(**parameters)
    fitted.fit(train_x, train_y)
    training_probability = fitted.predict_proba(train_x)[:, 1]
    internal_probability = fitted.predict_proba(test_x)[:, 1]
    booster = fitted.get_booster()
    native_model = Path(__file__).parent / "liver-xgboost-native.ubj"
    booster.save_model(native_model)

    # TreeSHAP explains the model's raw margin (log-odds), not percentage points.
    explainer = shap.TreeExplainer(fitted, feature_perturbation="tree_path_dependent", model_output="raw")
    explanation_sample = train_x.sample(min(1000, len(train_x)), random_state=42)
    sample_values = np.asarray(explainer.shap_values(explanation_sample))
    mean_absolute_shap = np.abs(sample_values).mean(axis=0)
    gain = booster.get_score(importance_type="gain")
    global_explanation = sorted(
        [
            {
                "feature": feature,
                "meanAbsoluteShap": round(float(mean_absolute_shap[index]), 8),
                "gain": round(float(gain.get(feature, 0.0)), 8),
            }
            for index, feature in enumerate(x.columns)
        ],
        key=lambda item: item["meanAbsoluteShap"],
        reverse=True,
    )

    payload = {
        "modelType": "XGBoost binary liver-disease classifier",
        "task": "Extended liver-disease screening classification",
        "sourceDataset": "extended_liver_mean_imputed_deduplicated.csv",
        "datasetRows": int(len(extended)), "duplicatesRemoved": 11572, "overlapRowsExcluded": 0,
        "developmentRows": int(len(development)), "trainingRows": int(len(train_indices)), "testRows": int(len(test_indices)),
        "trainingPercent": 85, "testPercent": 15,
        "classes": ["No liver disease label", "Liver disease label"], "classCount": 2,
        "positiveClass": "Liver disease label", "featureColumns": x.columns.tolist(),
        "decisionThreshold": round(threshold, 6), "baseScore": 0.5,
        "trees": [json.loads(tree) for tree in booster.get_dump(dump_format="json")],
        "nativeModel": native_model.name,
        "shapOutputSpace": "raw_margin_log_odds",
        "globalExplanation": global_explanation,
        "metrics": metrics(test_y, internal_probability, threshold),
        "trainingMetrics": metrics(train_y, training_probability, threshold),
        "hyperparameters": parameters,
        "selection": "Five-fold stratified randomized search restricted to shallow, strongly regularized trees, with out-of-fold threshold selection. All 19,119 cleaned rows participate in the 85/15 development split; only fully identical duplicates were removed during dataset cleaning.",
    }
    output = Path(__file__).parent / "liver-xgboost-model.json"
    output.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps({key: value for key, value in payload.items() if key not in {"trees", "featureColumns"}}, indent=2))


if __name__ == "__main__":
    main()
