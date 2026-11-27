import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../components/SviRecepti.module.scss";
import Header from "../components/Header";
import Footer from "../components/Footer";

const createSlug = (naziv) =>
  naziv
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[čć]/g, "c")
    .replace(/[š]/g, "s")
    .replace(/[ž]/g, "z")
    .replace(/[đ]/g, "dj");

const renderStar = (starNumber, rating) => {
  if (rating >= starNumber) {
    return (
      <span
        key={starNumber}
        style={{ fontSize: "1.5rem", color: "#FFD700", marginRight: "3px" }}
      >
        ★
      </span>
    );
  } else if (rating + 0.5 >= starNumber) {
    return (
      <span
        key={starNumber}
        style={{
          marginRight: "3px",
          display: "inline-block",
          width: "1.5rem",
          height: "1.5rem",
          position: "relative",
          verticalAlign: "middle",
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFD700"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
        >
          <defs>
            <linearGradient id={`halfGradient${starNumber}`}>
              <stop offset="50%" stopColor="#FFD700" />
              <stop offset="50%" stopColor="#ccc" />
            </linearGradient>
          </defs>
          <polygon
            fill={`url(#halfGradient${starNumber})`}
            points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          />
        </svg>
      </span>
    );
  } else {
    return (
      <span
        key={starNumber}
        style={{ fontSize: "1.5rem", color: "#ccc", marginRight: "3px" }}
      >
        ☆
      </span>
    );
  }
};

const OcenjeniReceptiPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [ocenjeniRecepti, setOcenjeniRecepti] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOcenjene = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setOcenjeniRecepti([]);
          setLoading(false);
          return;
        }

        const res = await fetch("http://localhost:5103/api/ocene/user", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) throw new Error("Greška pri dohvatanju ocenjenih recepata.");

        const data = await res.json();
        setOcenjeniRecepti(data);
      } catch (err) {
        console.error(err);
        setOcenjeniRecepti([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOcenjene();
  }, []);

  const filteredFavorites = ocenjeniRecepti
    .filter((r) => r.naziv.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => b.ocena - a.ocena); 
  if (loading) return <div>Učitavanje ocenjenih recepata...</div>;

  return (
    <div>
      <Header />

      <div className={styles.container}>
        <div className={styles.searchWrapper}>
          <input
            type="text"
            placeholder="Pretraži ocenjene recepte..."
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className={styles.receptList}>
          {filteredFavorites.length > 0 ? (
            filteredFavorites.map((recept, i) => (
              <div
                key={i}
                className={styles.receptCard}
                onClick={() => navigate(`/recept/${createSlug(recept.naziv)}`)}
                style={{ cursor: "pointer" }}
              >
                <img src={recept.slika} alt={recept.naziv} />
                <div className={styles.receptInfo}>
                  <h3>{recept.naziv}</h3>
                  <p>
                    <b>Vreme pripreme:</b> {recept.vremePripreme} min
                  </p>
                  <p>
                    <b>Kategorija:</b> {recept.kategorija}
                  </p>
                  <p>{recept.kratakOpis}</p>
                  <div style={{ marginTop: "8px" }}>
                    {[1, 2, 3, 4, 5].map((star) => renderStar(star, recept.ocena))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className={styles.noFavorites}>Nema ocenjenih recepata.</p>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default OcenjeniReceptiPage;
