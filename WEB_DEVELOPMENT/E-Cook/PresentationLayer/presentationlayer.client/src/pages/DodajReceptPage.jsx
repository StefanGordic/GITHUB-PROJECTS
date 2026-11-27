import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import styles from "../styles/DodajReceptPage.module.scss";
import { FaTrash } from "react-icons/fa";
import { decodeToken } from "react-jwt";

const DodajReceptPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    naziv: "",
    tag: "",
    slikaRecepta: "",
    vremePripreme: "",
    nacinPripreme: "",
    sastojak: "",
    kolicina: "",
    kratakOpis: "",  
  });

  const userId = localStorage.getItem("userId");

    if (!userId) {
      alert("Nevalidan korisnik. Molimo prijavite se ponovo.");
      navigate("/login");
      return;
    }

  const [errors, setErrors] = useState({});
  const [sastojci, setSastojci] = useState([]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setErrors((prev) => ({
      ...prev,
      [e.target.name]: "",
    }));
  };

  const handleDodajSastojak = () => {
    if (!formData.sastojak.trim() || !formData.kolicina.trim()) return;
    setSastojci((prev) => [
      ...prev,
      { sastojak: formData.sastojak, kolicina: formData.kolicina },
    ]);
    setFormData((prev) => ({ ...prev, sastojak: "", kolicina: "" }));
  };

  const handleObrisiSastojak = (index) => {
    setSastojci((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.naziv.trim()) newErrors.naziv = "Naziv je obavezan!";
    if (!formData.tag.trim()) newErrors.tag = "Tag je obavezan!";
    if (!formData.vremePripreme.trim()) newErrors.vremePripreme = "Vreme pripreme je obavezno!";
    if (!formData.nacinPripreme.trim()) newErrors.nacinPripreme = "Nacin pripreme je obavezan!";
    if (sastojci.length === 0) newErrors.sastojci = "Dodajte bar jedan sastojak!";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const vremeParsed = parseInt(formData.vremePripreme);
      if (isNaN(vremeParsed)) {
        alert("Vreme pripreme mora biti broj.");
        return;
      }

      const payload = {
        naziv: formData.naziv,
        kratakOpis: formData.kratakOpis,
        opis: formData.nacinPripreme,
        vreme: vremeParsed,
        kategorija: formData.tag,
        slikaRecepta: formData.slikaRecepta.trim()
          ? formData.slikaRecepta.trim()
          : "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png",
        autor: Number(localStorage.getItem("userId")),
        prosecnaOcena: 0.0,
        sastojci: sastojci.map((s) => ({
          naziv: s.sastojak,
          kolicina: s.kolicina,
        })),
      };

      const response = await fetch("http://localhost:5103/api/recept", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Neuspešno slanje recepta");
      }

      alert("Recept uspesno dodat!");
      navigate("/moji-recepti");
    } catch (error) {
      console.error("Greska:", error);
      alert("Doslo je do greske pri dodavanju recepta.");
    }
  };



  return (
    <div className={styles.container}>
      <Header />

      <div className={styles.mainContent}>
        <div className={styles.formContainer}>
          <h2>Kreiranje recepta</h2>
          <form onSubmit={handleSubmit} noValidate>
            <div className={styles.elementsContainer}>
              <div className={styles.formBox}>
                <label htmlFor="naziv">Naziv recepta:</label>
                <input
                  id="naziv"
                  name="naziv"
                  value={formData.naziv}
                  onChange={handleChange}
                  placeholder="Unesite naziv recepta"
                />
                {errors.naziv && <p className={styles.errorMessage}>{errors.naziv}</p>}

                <label htmlFor="tag">Tag:</label>
                <input
                  id="tag"
                  name="tag"
                  value={formData.tag}
                  onChange={handleChange}
                  placeholder="Unesite tag"
                />
                {errors.tag && <p className={styles.errorMessage}>{errors.tag}</p>}

                <label htmlFor="slikaRecepta">Slika recepta (opciono):</label>
                <input
                  id="slikaRecepta"
                  name="slikaRecepta"
                  value={formData.slikaRecepta}
                  onChange={handleChange}
                  placeholder="Unesite URL slike recepta"
                />

                <label htmlFor="vremePripreme">Vreme pripreme:</label>
                <input
                  id="vremePripreme"
                  name="vremePripreme"
                  value={formData.vremePripreme}
                  onChange={handleChange}
                  placeholder="Unesite vreme pripreme (u minutima)"
                />
                {errors.vremePripreme && <p className={styles.errorMessage}>{errors.vremePripreme}</p>}

                <label htmlFor="tag">Kratak opis recepta:</label>
                <input
                  id="kratakOpis"
                  name="kratakOpis"
                  value={formData.kratakOpis}
                  onChange={handleChange}
                  placeholder="Unesite kratak opis recepta"
                />
                {errors.kratakOpis && <p className={styles.errorMessage}>{errors.kratakOpis}</p>}
              </div>

              <div className={styles.imagePreview}>
                <img
                  src={
                    formData.slikaRecepta.trim()
                      ? formData.slikaRecepta
                      : "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png"
                  }
                  alt="Preview recepta"
                />
              </div>

              <div className={styles.sastojciSection}>
                <h3>Sastojci:</h3>

                <input
                  id="sastojak"
                  name="sastojak"
                  value={formData.sastojak}
                  onChange={handleChange}
                  placeholder="Unesite sastojak"
                />

                <input
                  id="kolicina"
                  name="kolicina"
                  value={formData.kolicina}
                  onChange={handleChange}
                  placeholder="Unesite kolicinu"
                />

                <div className={styles.sastojakButton}>
                  <button type="button" onClick={handleDodajSastojak}>
                    Dodaj sastojak
                  </button>
                </div>

                {errors.sastojci && (
                  <p className={styles.errorMessage}>{errors.sastojci}</p>
                )}

                <ul className={styles.sastojciList}>
                  {sastojci.map(({ sastojak, kolicina }, i) => (
                    <li key={i} className={styles.sastojakItem}>
                      {sastojak} - {kolicina}
                      <button
                        type="button"
                        className={styles.deleteButton}
                        onClick={() => handleObrisiSastojak(i)}
                        aria-label={`Obrisi sastojak ${sastojak}`}
                      >
                        <FaTrash />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.descp}>
              <label htmlFor="nacinPripreme">Nacin pripreme:</label>
              <textarea
                id="nacinPripreme"
                name="nacinPripreme"
                className={styles.descriptionInput}
                value={formData.nacinPripreme}
                onChange={handleChange}
                placeholder="Unesite nacin pripreme"
                rows={8}
              />
              {errors.nacinPripreme && <p className={styles.errorMessage}>{errors.nacinPripreme}</p>}
            </div>

            <button type="submit" className={styles.submitButton}>
              Zavrsi
            </button>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default DodajReceptPage;
