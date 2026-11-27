import React from "react";
import styles from "../styles/homestyle.module.scss"; 
import Header from "../components/Header";
import Footer from "../components/Footer";
import SviRecepti from "../components/SviRecepti";
import { useState } from "react";
import recepti from "../temporarydatabase/database.json";

const SviReceptiPage = () => {
  const [search, setSearch] = useState("");

  const searchResults = recepti.filter(r =>
    r.naziv.toLowerCase().includes(search.toLowerCase()) ||
    r.opis.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 3);

  return (
    <div className={styles.container}>
      <Header />

        <SviRecepti recepti={recepti} />

      <Footer />
    </div>
  );
};

export default SviReceptiPage;