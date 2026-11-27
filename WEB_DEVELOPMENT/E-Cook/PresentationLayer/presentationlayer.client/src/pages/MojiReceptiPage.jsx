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

const MojiReceptiPage = () => {
  const navigate = useNavigate();
  const [mojiRecepti, setMojiRecepti] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMyRecipes = async () => {
    setLoading(true);
    setError(null);
    const user = getUserFromToken();
    if (!user || !user.sub) {
      setError("Korisnik nije ulogovan");
      setLoading(false);
      return;
    }

    const userId = parseInt(user.sub);

    try {
      const res = await fetch("http://localhost:5103/api/Recept", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!res.ok) throw new Error("Greška pri dohvatanju recepata");

      const recepti = await res.json();

      const normalized = recepti.map((r) => ({
        id: r.IdRecepta,
        naziv: r.Naziv,
        kratakOpis: r.KratakOpis,
        opis: r.Opis,
        vreme: r.Vreme,
        kategorija: r.Kategorija,
        slikaRecepta: r.SlikaRecepta,
        autor: r.Autor,
      }));

      const receptiKorisnika = normalized.filter((r) => r.autor === userId);

      setMojiRecepti(receptiKorisnika);
    } catch (err) {
      setError(err.message || "Nepoznata greška");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRecipes();
  }, []);

  const handleSelectRecept = (recept) => {
    const slug = createSlug(recept.naziv);
    navigate(`/recept/${slug}`);
  };

  const handleDeleteRecept = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Da li ste sigurni da želite da obrišete recept?")) return;

    try {
      const res = await fetch(`http://localhost:5103/api/Recept/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Greška pri brisanju recepta");
      }

      alert("Recept uspešno obrisan");
      setMojiRecepti((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert("Greška: " + err.message);
    }
  };

  if (loading) return <div>Učitavanje recepata...</div>;
  if (error) return <div>Greška: {error}</div>;

  return (
    <div>
      <Header />
      <div className={styles.container}>
        <h1>Moji recepti</h1>

        {mojiRecepti.length > 0 ? (
          <div className={styles.receptList}>
            {mojiRecepti.map((recept, i) => (
              <div key={i} style={{ marginBottom: "30px" }}>
                <div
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

                <button
                  onClick={(e) => handleDeleteRecept(recept.id, e)}
                  className={styles.deleteButton}
                >
                  Obriši
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p>Niste dodali nijedan recept.</p>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default MojiReceptiPage;
