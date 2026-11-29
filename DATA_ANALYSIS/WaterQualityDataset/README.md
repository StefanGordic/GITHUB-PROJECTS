# Water Quality - Analiza i klasterizacija kvaliteta vode

Projekat analizira merenja kvaliteta vode sa mernih stanica za 2021, 2022. i 2023. godinu. Uzorci vode su podeljeni u grupe (čista i zagađena voda) pomoću mašinskog učenja.

## Šta je rađeno

- **Priprema podataka** (`webmajning4.ipynb`): spojena su tri godišnja dataset-a (`odkv2021.csv`, `odkv2022.csv`, `odkv2023.csv`). Izdvojeno je 17 bitnih parametara kvaliteta vode: temperatura, pH, rastvoreni kiseonik, mutnoća, azot, fosfor, BPK-5 i drugi. Iz vrednosti je uklonjen znak `<`, pa su pretvorene u brojeve, a nedostajuće vrednosti su popunjene medijanom. Sređeni podaci su sačuvani u `water_quality_ml_dataset.csv`.
- **Vizuelizacija**: histogrami raspodele parametara, odnos temperature i rastvorenog kiseonika, box plotovi parametara po godinama i korelaciona matrica (`output.png`).
- **K-means klasterizacija**: podaci su standardizovani i podeljeni na trening i test skup (70/30). K-means sa 2 klastera deli uzorke na čistu i zagađenu vodu. Silhouette score je **0.51** na trening skupu i **0.45** na test skupu. Rezultati su prikazani preko PCA projekcije.
- **Random Forest klasifikacija**: klasteri iz K-means-a su korišćeni kao labele za Random Forest klasifikator. Na test skupu je postignuta tačnost od **97.2%** (F1-score 0.97). Model je ocenjen i preko ROC krive.
- **Prvi eksperiment** (`web4.ipynb`): poređenje K-means i hijerarhijske klasterizacije sa 3 klastera na manjem broju parametara, sa PCA prikazom.

## Korelaciona matrica

![Korelaciona matrica](output.png)

## Tehnologije

Python, pandas, NumPy, Matplotlib, Seaborn, scikit-learn (StandardScaler, KMeans, AgglomerativeClustering, PCA, RandomForestClassifier)

## Pokretanje

```
pip install pandas numpy matplotlib seaborn scikit-learn jupyter
jupyter notebook webmajning4.ipynb
```
