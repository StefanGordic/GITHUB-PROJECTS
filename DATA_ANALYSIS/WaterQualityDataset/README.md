# Water Quality - Water Quality Analysis and Clustering

The project analyzes water quality measurements from monitoring stations for 2021, 2022 and 2023. The water samples are divided into groups (clean and polluted water) using machine learning.

## What was done

- **Data preparation** (`webmajning4.ipynb`): the three yearly datasets were merged (`odkv2021.csv`, `odkv2022.csv`, `odkv2023.csv`). 17 important water quality parameters were extracted: temperature, pH, dissolved oxygen, turbidity, nitrogen, phosphorus, BOD-5 and others. The `<` sign was removed from the values, they were converted to numbers, and missing values were filled with the median. The cleaned data was saved to `water_quality_ml_dataset.csv`.
- **Visualization**: histograms of the parameter distributions, the relationship between temperature and dissolved oxygen, box plots of the parameters by year and the correlation matrix (`output.png`).
- **K-means clustering**: the data was standardized and split into training and test sets (70/30). K-means with 2 clusters divides the samples into clean and polluted water. The silhouette score is **0.51** on the training set and **0.45** on the test set. The results are shown with a PCA projection.
- **Random Forest classification**: the clusters from K-means were used as labels for a Random Forest classifier. An accuracy of **97.2%** (F1-score 0.97) was achieved on the test set. The model was also evaluated with a ROC curve.
- **First experiment** (`web4.ipynb`): a comparison of K-means and hierarchical clustering with 3 clusters on a smaller number of parameters, with a PCA view.

## Correlation matrix

![Correlation matrix](output.png)

## Technologies

Python, pandas, NumPy, Matplotlib, Seaborn, scikit-learn (StandardScaler, KMeans, AgglomerativeClustering, PCA, RandomForestClassifier)

## Running

```
pip install pandas numpy matplotlib seaborn scikit-learn jupyter
jupyter notebook webmajning4.ipynb
```
