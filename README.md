# OrganOxAI clinical dashboard

This project combines the supplied BioPulse React frontend with a same-origin Node/Express inference API.

## Run locally

```powershell
npm install
npm start
```

Open:

- Clinical portal: `http://localhost:3000/`
- ML model testing: `http://localhost:3000/model-testing`

`npm start` builds the Vite frontend and serves both the SPA and API from one process.

## Verification

```powershell
npm test
```

The test command performs TypeScript checking, creates a production build, and exercises valid and invalid requests against the ML API.

## API

- `GET /api/health`
- `POST /api/predict`

The model testing page is for synthetic or de-identified data only. Its dataset-label confidence scores are not diagnostic probabilities.

## Liver XGBoost model

The model-testing dashboard includes a binary liver-disease screening model trained from the cleaned extended liver dataset. It uses age, gender, total and direct bilirubin, alkaline phosphatase, ALT, AST, total proteins, albumin, and the albumin/globulin ratio.

This is the only active inference model. Starting, testing, and retraining the application require only the ILPD liver dataset and never request any legacy datasets.

The checked-in model uses all 19,119 cleaned rows across an 85/15 stratified development split: 16,251 training rows and 2,868 untouched test rows. It was selected with five-fold stratified randomized search restricted to shallow, strongly regularized trees. Only fully identical duplicate rows were removed during cleaning; no near-duplicate or ILPD-overlap rows were excluded. Training accuracy is 73.0% and holdout accuracy is 73.2%, indicating no material train-test overfitting gap. OpenAI does not make the prediction; when configured, it only explains the local model output and supplied measurements.

To reproduce the model:

```powershell
python -m pip install -r server/requirements-liver.txt
python server/train_extended_liver_xgboost.py
```

Restart `npm start` after retraining so Node reloads `server/liver-xgboost-model.json`.
# Local TreeSHAP explainability

The liver prediction endpoint also returns the five strongest patient-specific TreeSHAP contributors. SHAP values explain the XGBoost raw margin (log-odds); they are not probability-point changes or medical causes. Prediction remains available if the optional Python explanation worker cannot start.

From PowerShell in the project folder, create the local Python environment once:

```powershell
& 'C:\Users\PREDATOR\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\server\requirements-liver.txt
```

If `python` is installed globally, `python -m venv .venv` is equivalent. Set `PYTHON_PATH` only when you want the server to use a different interpreter.

The native booster is produced alongside the existing JSON tree export by:

```powershell
.\.venv\Scripts\python.exe .\server\train_extended_liver_xgboost.py
```

Run the complete verification with `npm.cmd test`, then start the app with `npm.cmd start` and open `http://localhost:3000/model-testing`.

