import React, { useState } from "react";
import styles from "../styles/RegisterPage.module.scss";

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: "",
    ime: "",
    prezime: "",
    email: "",
    lozinka: "",
    potvrdiLozinku: "",
  });

  const [errors, setErrors] = useState({});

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

  const handleSubmit = (e) => {
    e.preventDefault();

    let newErrors = {};

    if (!formData.username.trim()) newErrors.username = "Korisničko ime je obavezno!";
    if (!formData.ime.trim()) newErrors.ime = "Ime je obavezno!";
    if (!formData.prezime.trim()) newErrors.prezime = "Prezime je obavezno!";
    if (!formData.email.trim()) newErrors.email = "Email je obavezan!";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Email nije validan!";
    if (!formData.lozinka) newErrors.lozinka = "Lozinka je obavezna!";
    if (!formData.potvrdiLozinku)
      newErrors.potvrdiLozinku = "Potvrda lozinke je obavezna!";
    else if (formData.lozinka !== formData.potvrdiLozinku)
      newErrors.potvrdiLozinku = "Lozinke se ne poklapaju!";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    alert("Registracija uspešna!");
    setFormData({
      username: "",
      ime: "",
      prezime: "",
      email: "",
      lozinka: "",
      potvrdiLozinku: "",
    });
    setErrors({});
  };

  return (
    <section className={styles.wholepage}>
      <div className={styles.registerforma}>
        <h1>Register</h1>
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="username">Korisničko ime:</label>
          <input
            type="text"
            id="username"
            name="username"
            value={formData.username}
            onChange={handleChange}
          />
          {errors.username && <p className={styles.errorMessage}>{errors.username}</p>}

          <label htmlFor="ime">Ime:</label>
          <input
            type="text"
            id="ime"
            name="ime"
            value={formData.ime}
            onChange={handleChange}
          />
          {errors.ime && <p className={styles.errorMessage}>{errors.ime}</p>}

          <label htmlFor="prezime">Prezime:</label>
          <input
            type="text"
            id="prezime"
            name="prezime"
            value={formData.prezime}
            onChange={handleChange}
          />
          {errors.prezime && <p className={styles.errorMessage}>{errors.prezime}</p>}

          <label htmlFor="email">Email:</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
          />
          {errors.email && <p className={styles.errorMessage}>{errors.email}</p>}

          <label htmlFor="lozinka">Lozinka:</label>
          <input
            type="password"
            id="lozinka"
            name="lozinka"
            value={formData.lozinka}
            onChange={handleChange}
          />
          {errors.lozinka && <p className={styles.errorMessage}>{errors.lozinka}</p>}

          <label htmlFor="potvrdiLozinku">Potvrdi lozinku:</label>
          <input
            type="password"
            id="potvrdiLozinku"
            name="potvrdiLozinku"
            value={formData.potvrdiLozinku}
            onChange={handleChange}
          />
          {errors.potvrdiLozinku && (
            <p className={styles.errorMessage}>{errors.potvrdiLozinku}</p>
          )}

          <div className={styles.registerDugme}>
            <button type="submit">Register</button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default RegisterPage;
