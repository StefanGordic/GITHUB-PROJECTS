import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../components/SviRecepti.module.scss";

const SviRecepti = () => {
  const [recepti, setRecepti] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredRecepti, setFilteredRecepti] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();

  const createSlug = (naziv) =>
    naziv
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[čć]/g, "c")
      .replace(/[š]/g, "s")
      .replace(/[ž]/g, "z")
      .replace(/[đ]/g, "dj");

  useEffect(() => {
    const fetchRecepti = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }
      try {
        const response = await fetch("http://localhost:5103/api/ocene", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.status === 401) {
          navigate("/login");
          return;
        }

        if (!response.ok) throw new Error("Greška u dohvatanju recepata");

        const data = await response.json();

        const normalized = data.map((r) => ({
          id: r.IdRecepta,
          naziv: r.Naziv,
          kratakOpis: r.KratakOpis,
          vreme: r.Vreme,
          kategorija: r.Kategorija,
          slikaRecepta: r.SlikaRecepta,
          prosecnaOcena: r.ProsecnaOcena ? parseFloat(r.ProsecnaOcena) : 0,
        }));

        setRecepti(normalized);
      } catch (error) {
        console.error(error);
      }
    };

    fetchRecepti();
  }, [navigate]);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredRecepti([]);
      setShowDropdown(false);
    } else {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = recepti.filter((r) =>
        r.naziv.toLowerCase().includes(lowerSearch)
      );
      setFilteredRecepti(filtered);
      setShowDropdown(filtered.length > 0);
    }
  }, [searchTerm, recepti]);

  const handleSelectRecept = (recept) => {
    const slug = createSlug(recept.naziv);
    navigate(`/recept/${slug}`);
    setSearchTerm("");
    setShowDropdown(false);
  };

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

  return (
    <div className={styles.container}>
      <div className={styles.searchWrapper}>
        <input
          type="text"
          placeholder="Pretražite recepte..."
          className={styles.searchInput}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoComplete="off"
        />
        {showDropdown && (
          <div className={styles.searchDropdown}>
            {filteredRecepti.slice(0, 5).map((recept, index) => (
              <div
                key={index}
                className={styles.dropdownItem}
                onClick={() => handleSelectRecept(recept)}
              >
                <img
                  src={
                    recept.slikaRecepta ||
                    "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png"
                  }
                  alt={recept.naziv}
                />
                <div>
                  <h4>{recept.naziv}</h4>
                  <p>{recept.kratakOpis || "Nema opisa"}</p>
                  <div className={styles.starRating}>
                    {[1, 2, 3, 4, 5].map((star) =>
                      renderStar(star, recept.prosecnaOcena)
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.receptList}>
        {recepti.map((recept, index) => {
          const avgRating = recept.prosecnaOcena || 0;

          return (
            <div
              key={index}
              className={styles.receptCard}
              onClick={() => handleSelectRecept(recept)}
              style={{ cursor: "pointer" }}
            >
              <img
                src={
                  recept.slikaRecepta ||
                  "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png"
                }
                alt={recept.naziv}
              />
              <div className={styles.receptInfo}>
                <h3>{recept.naziv}</h3>
                <p>
                  <b>Vreme pripreme:</b> {recept.vreme} min
                </p>
                <p>
                  <b>Kategorija:</b> {recept.kategorija}
                </p>
                <p>{recept.kratakOpis || "Nema opisa"}</p>
                <div className={styles.starRating}>
                  {[1, 2, 3, 4, 5].map((star) => renderStar(star, avgRating))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SviRecepti;
