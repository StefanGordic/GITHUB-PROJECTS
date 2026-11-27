import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import styles from "../styles/ReceptPage.module.scss";
import Header from "../components/Header";

const ReceptPage = () => {
  const { slug } = useParams();
  const [recept, setRecept] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchRecept = async () => {
      try {
        const res = await fetch(`http://localhost:5103/api/recept/slug/${slug}`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
          },
        });

        if (!res.ok) {
          console.error("Greška prilikom dohvatanja recepta");
          return;
        }

        const data = await res.json();
        setRecept(data);

    //     const favoriteRes = await fetch(
    //       `http://localhost:5103/api/omiljeni/postoji/${data.Id}`,
    //       {
    //         headers: {
    //           Authorization: token ? `Bearer ${token}` : "",
    //         },
    //       }
    //     );

    //     if (favoriteRes.ok) {
    //       const isFav = await favoriteRes.json();
    //       setIsFavorite(isFav);
    //     }
       } catch (error) {
         console.error("Greška:", error);
       }
     };
      
    fetchRecept();
  }, [slug]);

  // const toggleFavorite = async () => {
  //   if (!recept || !token) return;

  //   try {
  //     if (isFavorite) {
  //       const res = await fetch(`http://localhost:5103/api/omiljeni/${recept.Id}`, {
  //         method: "DELETE",
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //         },
  //       });
  //       if (res.ok) {
  //         setIsFavorite(false);
  //       }
  //     } else {
  //       const res = await fetch("http://localhost:5103/api/omiljeni", {
  //         method: "POST",
  //         headers: {
  //           "Content-Type": "application/json",
  //           Authorization: `Bearer ${token}`,
  //         },
  //         body: JSON.stringify({ idRecepta: recept.Id }),
  //       });
  //       if (res.ok) {
  //         setIsFavorite(true);
  //       }
  //     }
  //   } catch (error) {
  //     console.error("Greška prilikom ažuriranja omiljenih:", error);
  //   }
  // };

  if (!recept) return <div>Učitavanje...</div>;

  return (
    <div className={styles.page}>
      <Header />
      <div className={styles.container}>
        <div className={styles.titleWithFavorite}>
          <h1 className={styles.title}>{recept.Naziv}</h1>
          {/* <span
            onClick={toggleFavorite}
            style={{
              cursor: "pointer",
              fontSize: "2rem",
              color: isFavorite ? "red" : "gray",
              marginLeft: "1rem",
              userSelect: "none",
            }}
            title={isFavorite ? "Ukloni iz omiljenih" : "Dodaj u omiljene"}
          >
            {isFavorite ? "♥" : "♡"}
          </span> */}
        </div>
        <img src={recept.Slika} alt={recept.Naziv} className={styles.image} />
        <p className={styles.kratakOpis}><strong>Opis:</strong> {recept.KratakOpis}</p>
        <p><strong>Vreme pripreme:</strong> {recept.Vreme} minuta</p>
        <p><strong>Kategorija:</strong> {recept.Kategorija}</p>
        <div className={styles.sastojci}>
          <h3>Sastojci:</h3>
          <ul>
            {recept.Sastojci?.map((sastojak, index) => (
              <li key={index}>{sastojak}</li>
            ))}
          </ul>
        </div>
        <div className={styles.priprema}>
          <h3>Priprema:</h3>
          <p>{recept.Priprema}</p>
        </div>
      </div>
    </div>
  );
};

export default ReceptPage;
