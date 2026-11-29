# Data Analysis - Sales Prediction

The project analyzes sales data from the [Superstore Sales](https://www.kaggle.com/datasets/bhanupratapbiswas/superstore-sales) dataset and predicts future monthly sales by region and city using time series models.

## What was done

- **Data analysis** (`Analiza.ipynb`): data cleaning (missing values, duplicates), One-Hot encoding of regions and visualizations of sales over time, by region, city and year. At the end, the columns needed for prediction (`Order_Date`, `Sales`, `City`, `Region`) were extracted and saved to `Superstore.csv`.
- **Prediction by region** (`Region.ipynb`): monthly sales were grouped by region, split into training, validation and test sets (70/15/15), and **ARIMA** and **Prophet** models were trained. The models were evaluated with R², MAE and MAPE, then trained for all 4 regions and saved to `region_models.pkl`.
- **Prediction by city** (`Grad.ipynb`): the same process for cities (the examples are San Francisco and New York City). Models were trained for all cities that have enough months of data and saved to `city_models.pkl`.
- **API** (`api.py`): a FastAPI service with the `/predict_region` and `/predict_city` routes, which returns the ARIMA and Prophet predictions for a given number of months ahead.
- **Application** (`app.py`): a Streamlit interface where you choose a region or a city and the number of months, and the prediction is shown on a chart.

## Technologies

Python, pandas, NumPy, Matplotlib, Seaborn, pmdarima (ARIMA), Prophet, scikit-learn, FastAPI, Streamlit

## Running

```
pip install pandas numpy matplotlib seaborn pmdarima prophet scikit-learn joblib fastapi uvicorn streamlit requests
uvicorn api:app --reload
streamlit run app.py
```

Run the API and the application in two separate terminals, from this folder.
