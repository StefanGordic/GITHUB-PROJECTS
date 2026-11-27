import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import styles from "../components/SviRecepti.module.scss";

const createSlug = (naziv) =>
  naziv
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[čć]/g, "c")
    .replace(/[š]/g, "s")
    .replace(/[ž]/g, "z")
    .replace(/[đ]/g, "dj");

const getUserFromToken = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const base64Payload = token.split(".")[1];
    const decodedPayload = JSON.parse(atob(base64Payload));
    return decodedPayload;
  } catch (err) {
    console.error("Nevalidan token", err);
    return null;
  }
};

const OmiljeniReceptiPage = () => {
  const navigate = useNavigate();
  const [omiljeniRecepti, setOmiljeniRecepti] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchFavorites = async () => {
    setLoading(true);
    const user = getUserFromToken();
    if (!user || !user.sub) {
      setError("Korisnik nije ulogovan");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`http://localhost:5103/api/OmiljeniRecepti`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!res.ok) {
        console.log("Status:", res.status);
        const errText = await res.text();
        console.log("Detalji greške:", errText);
        throw new Error("Greška pri dohvatanju omiljenih recepata");
        }

      const data = await res.json();
      setOmiljeniRecepti(data);
    } catch (err) {
      setError(err.message || "Greška");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const handleSelectRecept = (recept) => {
    const slug = createSlug(recept.naziv);
    navigate(`/recept/${slug}`);
  };

  if (loading) return <div>Učitavanje...</div>;
  if (error) return <div>Greška: {error}</div>;

  return (
    <div>
      <Header />
      <div className={styles.container}>
        <h1>Omiljeni Recepti</h1>

        {omiljeniRecepti.length > 0 ? (
          <div className={styles.receptList}>
            {omiljeniRecepti.map((recept, i) => (
              <div
                key={i}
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
                  <p><b>Vreme pripreme:</b> {recept.vreme} min</p>
                  <p><b>Kategorija:</b> {recept.kategorija}</p>
                  <p>{recept.kratakOpis}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>Nemate omiljenih recepata.</p>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default OmiljeniReceptiPage;
