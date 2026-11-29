import streamlit as st
import requests, json
import pandas as pd
import numpy as np
import os
import joblib

st.set_page_config(page_title="Predikcija prodaje", layout="centered")

st.sidebar.header("API Povezivanje")
api_url = st.sidebar.text_input("FastAPI endpoint", value="http://127.0.0.1:8000").rstrip("/")

st.markdown("<h1 style='text-align:center;'>Predikcija prodaje</h1>", unsafe_allow_html=True)

##Resetovanje kada se menja tip predikcije
pred_type = st.radio("Izaberi tip predikcije:", ["Region", "City"])
if "last_pred_type" not in st.session_state or st.session_state.last_pred_type != pred_type:
    st.session_state.prediction_data = None
    st.session_state.selection = None
    st.session_state.n_periods = None
    st.session_state.last_pred_type = pred_type

##Izbor Region ili City
if pred_type == "Region":
    available_regions = ["South", "East", "West", "Central"]
    selection = st.selectbox("Region", available_regions)
else:
    allowed_cities = []
    if os.path.exists("city_models.pkl"):
        try:
            models_data = joblib.load("city_models.pkl")
            allowed_cities = models_data.get("valid_cities", [])
        except Exception as e:
            st.error(f"Greška pri učitavanju modela: {e}")
    if not allowed_cities:
        df_data = pd.read_csv("Superstore.csv", parse_dates=["Order_Date"])
        df_data['Month'] = df_data['Order_Date'].dt.to_period('M').dt.to_timestamp()
        city_counts = df_data.groupby("City")["Month"].nunique()
        allowed_cities = city_counts[city_counts >= 12].index.tolist()
    selection = st.selectbox("City", allowed_cities)

##Broj meseci unapred i dugme Predvidi
n_periods = st.number_input("Broj meseci unapred", min_value=1, max_value=24, value=12)
submitted = st.button("Predvidi")

#Poziv za API
def call_api(endpoint, payload: dict):
    try:
        r = requests.post(endpoint, json=payload, timeout=300)
        if r.status_code != 200:
            return None, f"Greška API ({r.status_code}): {r.text}"
        return r.json(), None
    except requests.exceptions.RequestException as e:
        return None, f"Nije moguće povezati se sa API: {e}"

##Klik na Predvidi
if submitted:
    endpoint = f"{api_url}/predict_region" if pred_type == "Region" else f"{api_url}/predict_city"
    payload = {"region": selection, "n_periods": int(n_periods)} if pred_type == "Region" else {"city": selection, "n_periods": int(n_periods)}

    with st.spinner("Računam…"):
        data, err = call_api(endpoint, payload)

    if err:
        st.error(err)
    else:
        st.session_state["prediction_data"] = data
        st.session_state["selection"] = selection
        st.session_state["n_periods"] = int(n_periods)

##Prikaz rezultata
if st.session_state.get("prediction_data") is not None:
    data = st.session_state["prediction_data"]
    selection = st.session_state["selection"]
    n_periods = st.session_state["n_periods"]

    months = pd.to_datetime(data.get("months", []))
    arima_pred = pd.Series(data.get("arima_pred", []), index=months, dtype="float").replace({None: np.nan})
    prophet_pred = pd.Series(data.get("prophet_pred", []), index=months, dtype="float").replace({None: np.nan})

    st.markdown(f"**{selection} — {int(n_periods)} meseci unapred**")
    st.markdown(f"### ARIMA predikcija: {arima_pred.round(2).tolist()}")
    st.markdown(f"### Prophet predikcija: {prophet_pred.round(2).tolist()}")

    ##Radio dugmad
    line_option = st.radio(
        "Izaberi koje linije prikazati na grafu:",
        ["ARIMA", "Prophet", "ARIMA + Prophet"]
    )

    df_plot = pd.DataFrame()
    if line_option == "ARIMA":
        df_plot["ARIMA"] = arima_pred
    elif line_option == "Prophet":
        df_plot["Prophet"] = prophet_pred
    else:
        df_plot["ARIMA"] = arima_pred
        df_plot["Prophet"] = prophet_pred

    st.line_chart(df_plot)
