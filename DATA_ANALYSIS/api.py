from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, validator
import pandas as pd
import numpy as np
import joblib
from prophet import Prophet

##Učitavanje modela iz pickle fajlova
def safe_load(path, default):
    try:
        return joblib.load(path)
    except Exception:
        return default

region_models = safe_load("region_models.pkl", {})
arima_region   = region_models.get("arima_region", {})
prophet_region = region_models.get("prophet_region", {})
df_region      = region_models.get("df", pd.DataFrame())

city_models = safe_load("city_models.pkl", {})
arima_city   = city_models.get("arima_city", {})
prophet_city = city_models.get("prophet_city", {})
df_city      = city_models.get("df", pd.DataFrame())
valid_cities = city_models.get("valid_cities", [])

##FastAPI app
app = FastAPI(title="Predikcija prodaje - Regioni i Gradovi")

##Ulazni modeli
class RegionIn(BaseModel):
    region: str
    n_periods: int = 1

    @validator("region")
    def check_region(cls, v):
        allowed = ["South", "East", "West", "Central"]
        if v not in allowed:
            raise ValueError(f"Region must be one of {allowed}")
        return v

class CityIn(BaseModel):
    city: str
    n_periods: int = 1

    @validator("city")
    def check_city(cls, v):
        if v not in valid_cities:
            raise ValueError(f"City must have at least 12 months of data. Allowed: {valid_cities}")
        return v

##Sigurno mapiranje iz log prostora
def safe_expm1(x):
    x = np.array(x, dtype=np.float64)
    ##Ograničavanje da vrednosti ne prelaze granice
    x = np.clip(x, a_min=0, a_max=1e12)
    return np.round(np.expm1(x), 2).tolist()
    
##Pomoćne funkcije za predikciju
def _ensure_datetime(df: pd.DataFrame, date_col: str):
    df = df.copy()
    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
    return df

def _future_months_from_last(df: pd.DataFrame, date_col: str, n_periods: int):
    last_date = df[date_col].max()
    start = (last_date + pd.offsets.MonthBegin(1)) if pd.notna(last_date) else pd.Timestamp.today().to_period('M').to_timestamp()
    return pd.date_range(start=start, periods=n_periods, freq="MS")

def _seasonal_or_naive_fallback(df: pd.DataFrame, date_col: str, value_col: str, future_months: pd.DatetimeIndex):
    out = []
    if df.empty or value_col not in df.columns:
        return [None for _ in future_months]
    hist = df.dropna(subset=[value_col])
    if hist.empty:
        return [None for _ in future_months]
    hist["m"] = hist[date_col].dt.month
    mo_avgs = hist.groupby("m")[value_col].mean()
    last_val = hist[value_col].iloc[-1]
    global_mean = hist[value_col].mean()
    for ts in future_months:
        m = ts.month
        val = mo_avgs.loc[m] if (len(hist) >= 12 and m in mo_avgs.index) else (last_val if pd.notna(last_val) else global_mean)
        out.append(round(float(val), 2))
    return out

##Predikcija koristeći ARIMA
def _predict_arima(model_dict, df: pd.DataFrame, key: str, n_periods: int, date_col: str, value_col: str):
    df = _ensure_datetime(df, date_col)
    future_months = _future_months_from_last(df, date_col, n_periods)
    model = model_dict.get(key)

    if model is not None:
        try:
            pred_log = model.predict(n_periods=n_periods)
            ##Sigurno mapiranje(izbegavanje overflowa)
            pred = np.expm1(pred_log)
            ##Fallback ako su vrednosti nenormalne
            if not np.all(np.isfinite(pred)) or np.any(pred < 0):
                pred = _seasonal_or_naive_fallback(df, date_col, value_col, future_months)
            return [round(float(v), 2) for v in pred], future_months
        except Exception:
            pass

    ##Fallback ako ARIMA nije dostupna ili je došlo do greške
    return _seasonal_or_naive_fallback(df, date_col, value_col, future_months), future_months

def _predict_prophet(model_dict, df: pd.DataFrame, key: str, n_periods: int, date_col: str, value_col: str):
    df = _ensure_datetime(df, date_col)
    future_months = _future_months_from_last(df, date_col, n_periods)
    model = model_dict.get(key)

    if model is not None and Prophet is not None:
        try:
            future_df = pd.DataFrame({"ds": future_months})
            fc = model.predict(future_df)
            pred = fc["yhat"].clip(lower=0)

            hist_mean = df[value_col].mean() if value_col in df else 0
            hist_median = df[value_col].median() if value_col in df else hist_mean
            alpha = 0.7
            pred_blend = alpha * pred + (1 - alpha) * hist_median
            max_reasonable = hist_mean * 3 if hist_mean > 0 else pred_blend.max()
            pred_safe = np.clip(pred_blend, 0, max_reasonable)
            return pred_safe.round(2).tolist(), future_months
        except Exception:
            pass

    return _seasonal_or_naive_fallback(df, date_col, value_col, future_months), future_months


##API rute
@app.post("/predict_region")
def predict_region(p: RegionIn):
    df_filt = df_region[df_region["Region"]==p.region].sort_values("Month") if not df_region.empty else pd.DataFrame()
    if df_filt.empty:
        raise HTTPException(status_code=400, detail=f"No data for region {p.region}")

    arima_pred, months_a = _predict_arima(arima_region, df_filt, p.region, p.n_periods, "Month", "Sales")
    prophet_pred, months_p = _predict_prophet(prophet_region, df_filt, p.region, p.n_periods, "Month", "Sales")

    months = months_a if len(months_a) else months_p
    months_str = [m.strftime("%Y-%m-%d") for m in months]

    return {"region": p.region, "n_periods": p.n_periods, "months": months_str,
            "arima_pred": arima_pred, "prophet_pred": prophet_pred}


@app.post("/predict_city")
def predict_city(p: CityIn):
    df_filt = df_city[df_city["City"]==p.city].copy()
    if df_filt.empty:
        raise HTTPException(status_code=400, detail=f"No data for city {p.city}")

    ##Ove kolone su ds i y u city_models.pkl
    arima_pred, months_a = _predict_arima(arima_city, df_filt, p.city, p.n_periods, "ds", "y")
    prophet_pred, months_p = _predict_prophet(prophet_city, df_filt, p.city, p.n_periods, "ds", "y")

    months = months_a if len(months_a) else months_p
    min_len = min(len(months), len(arima_pred), len(prophet_pred))
    months = months[:min_len]
    arima_pred = arima_pred[:min_len]
    prophet_pred = prophet_pred[:min_len]
    months_str = [m.strftime("%Y-%m-%d") for m in months]

    return {"city": p.city, "n_periods": p.n_periods, "months": months_str,
            "arima_pred": arima_pred, "prophet_pred": prophet_pred}
