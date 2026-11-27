import React, { useState, useEffect } from "react";
import styles from "../styles/homestyle.module.scss"; 
import Header from "../components/Header";
import Footer from "../components/Footer";
import ReceptCarousel from "../components/ReceptCarousel";

const Home = () => {
  const [search, setSearch] = useState("");
  const [recepti, setRecepti] = useState([]);

  const kategorije = ["predjelo", "glavno jelo", "desert"];

  useEffect(() => {
    const token = localStorage.getItem("token");

    fetch("http://localhost:5103/api/recept", {
      headers: {
        Authorization: token ? `Bearer ${token}` : "",
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Greška pri dohvatanju recepata");
        return res.json();
      })
      .then((data) => {
        setRecepti(data);
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);

  const lowerSearch = search.toLowerCase();

  const searchResults = recepti
    .filter((r) => {
      const naziv = r.Naziv ?? "";
      const opis = r.Opis ?? "";
      return naziv.toLowerCase().includes(lowerSearch) || opis.toLowerCase().includes(lowerSearch);
    })
    .slice(0, 3);

  return (
    <div className={styles.container}>
      <Header />

      <div className={styles.searchWrapper}>
        <input
          type="text"
          placeholder="Pretražite recepte ovde..."
          className={styles.searchInput}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && searchResults.length > 0 && (
          <div className={styles.searchDropdown}>
            {searchResults.map((r, idx) => (
              <div key={idx} className={styles.dropdownItem}>
                <img
                  src={
                    r.SlikaRecepta ||
                    "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png"
                  }
                  alt={r.Naziv}
                />
                <div>
                  <h4>{r.Naziv}</h4>
                  <p>{r.KratakOpis || "Nema opisa"}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {kategorije.map((kategorija) => (
        <div key={kategorija} className={styles.carouselSection}>
          <h2 className={styles.carouselTitle}>{kategorija.toUpperCase()}</h2>
          <ReceptCarousel
            recepti={recepti.filter(
              (r) => r.Kategorija?.toLowerCase() === kategorija
            )}
          />
        </div>
      ))}

      <Footer />
    </div>
  );
};

export default Home;
