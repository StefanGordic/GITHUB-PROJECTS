# Data Analysis - Predikcija prodaje

Projekat analizira podatke o prodaji iz [Superstore Sales](https://www.kaggle.com/datasets/bhanupratapbiswas/superstore-sales) dataset-a i predviđa buduću mesečnu prodaju po regionima i gradovima pomoću modela za vremenske serije.

## Šta je rađeno

- **Analiza podataka** (`Analiza.ipynb`): čišćenje podataka (nedostajuće vrednosti, duplikati), One-Hot kodiranje regiona i vizuelizacije prodaje kroz vreme, po regionima, gradovima i godinama. Na kraju su izdvojene kolone potrebne za predikciju (`Order_Date`, `Sales`, `City`, `Region`) i sačuvane u `Superstore.csv`.
- **Predikcija po regionu** (`Region.ipynb`): mesečna prodaja je grupisana po regionu, podeljena na trening, validacioni i test skup (70/15/15) i trenirani su **ARIMA** i **Prophet** modeli. Modeli su ocenjeni preko R², MAE i MAPE, pa istrenirani za sva 4 regiona i sačuvani u `region_models.pkl`.
- **Predikcija po gradu** (`Grad.ipynb`): isti postupak za gradove (primeri su San Francisco i New York City). Modeli su istrenirani za sve gradove koji imaju dovoljno meseci podataka i sačuvani u `city_models.pkl`.
- **API** (`api.py`): FastAPI servis sa rutama `/predict_region` i `/predict_city`, koji vraća ARIMA i Prophet predikciju za zadati broj meseci unapred.
- **Aplikacija** (`app.py`): Streamlit interfejs u kome se biraju region ili grad i broj meseci, a predikcija se prikazuje na grafu.

## Tehnologije

Python, pandas, NumPy, Matplotlib, Seaborn, pmdarima (ARIMA), Prophet, scikit-learn, FastAPI, Streamlit

## Pokretanje

```
pip install pandas numpy matplotlib seaborn pmdarima prophet scikit-learn joblib fastapi uvicorn streamlit requests
uvicorn api:app --reload
streamlit run app.py
```

API i aplikaciju pokrenite u dva odvojena terminala, iz ovog foldera.
