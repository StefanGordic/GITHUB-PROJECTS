import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import styles from "../styles/ProfilePage.module.scss";

const DEFAULT_IMAGE_URL = "https://images.pexels.com/photos/1704488/pexels-photo-1704488.jpeg?cs=srgb&dl=pexels-sulimansallehi-1704488.jpg&fm=jpg";

const ProfilePage = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState(null);
    const [errors, setErrors] = useState({});

    const getValidImage = (url) => {
        if (!url || url.trim() === "") {
            return DEFAULT_IMAGE_URL;
        }
        return url;
    };

    useEffect(() => {
        const userId = 1;

        fetch(`http://localhost:5103/api/korisnik/${userId}`)
            .then((res) => {
                if (!res.ok) throw new Error("Greška u dohvatanju podataka");
                return res.json();
            })
            .then((data) => {
                setFormData({
                    username: data.username,
                    ime: data.ime,
                    prezime: data.prezime,
                    email: data.email,
                    titula: data.titula || "",
                    lozinka: "",
                    slika: getValidImage(data.slika)
                });
            })
            .catch((err) => console.error(err));
    }, []);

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

    const validate = () => {
        const newErrors = {};
        if (!formData.ime.trim()) newErrors.ime = "Ime je obavezno";
        if (!formData.prezime.trim()) newErrors.prezime = "Prezime je obavezno";
        if (!formData.email.trim()) newErrors.email = "Email je obavezan";
        else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Email nije validan";
        if (formData.lozinka && formData.lozinka.length < 6) newErrors.lozinka = "Lozinka mora imati bar 6 karaktera";
        return newErrors;
    };

    const handleSave = (e) => {
        e.preventDefault();
        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        fetch(`http://localhost:5103/api/korisnik/${formData.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData),
        })
            .then(res => res.ok ? alert("Podaci su sačuvani!") : alert("Greška pri čuvanju"))
            .catch(err => alert("Greška pri komunikaciji sa serverom"));
    };

    if (!formData) return <p>Učitavanje...</p>;

    return (
        <div className={styles.container}>
            <Header />

            <main className={styles.profilePage}>
                <form className={styles.profileForm} onSubmit={handleSave} noValidate>
                    <label>Username:</label>
                    <input type="text" name="username" value={formData.username} disabled />

                    <label>Ime:</label>
                    <input type="text" name="ime" value={formData.ime} onChange={handleChange} />
                    {errors.ime && <p className={styles.errorMessage}>{errors.ime}</p>}

                    <label>Prezime:</label>
                    <input type="text" name="prezime" value={formData.prezime} onChange={handleChange} />
                    {errors.prezime && <p className={styles.errorMessage}>{errors.prezime}</p>}

                    <label>Email:</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} />
                    {errors.email && <p className={styles.errorMessage}>{errors.email}</p>}

                    <label>Titula:</label>
                    <input type="text" name="titula" value={formData.titula} disabled />

                    <label>Lozinka:</label>
                    <input
                        type="password"
                        name="lozinka"
                        value={formData.lozinka}
                        onChange={handleChange}
                        placeholder="Unesite novu lozinku (opciono)"
                    />
                    {errors.lozinka && <p className={styles.errorMessage}>{errors.lozinka}</p>}

                    <div className={styles.buttonGroup}>
                        <button type="button" onClick={() => navigate("/")}>Back</button>
                        <button type="submit">Save</button>
                    </div>
                </form>

                <div className={styles.profileImageContainer}>
                    <img
                        src={formData.slika}
                        alt="Profile"
                        onError={(e) => { e.currentTarget.src = DEFAULT_IMAGE_URL; }}
                    />
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default ProfilePage;
