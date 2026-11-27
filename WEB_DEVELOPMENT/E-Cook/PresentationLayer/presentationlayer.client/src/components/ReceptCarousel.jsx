import React, { useState, useEffect } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import styles from "../components/ReceptCarousel.module.scss";
import { useNavigate } from "react-router-dom";

const ReceptCarousel = ({ recepti }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleCards, setVisibleCards] = useState(3);
  const [direction, setDirection] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const updateVisibleCards = () => {
      if (window.innerWidth <= 900) {
        setVisibleCards(1);
      } else if (window.innerWidth <= 1363) {
        setVisibleCards(2);
      } else {
        setVisibleCards(3);
      }
    };

    updateVisibleCards();
    window.addEventListener("resize", updateVisibleCards);

    return () => window.removeEventListener("resize", updateVisibleCards);
  }, []);

  const createSlug = (naziv) =>
    naziv
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[čć]/g, "c")
      .replace(/[š]/g, "s")
      .replace(/[ž]/g, "z")
      .replace(/[đ]/g, "dj");

  const handlePrev = () => {
    setDirection("left");
    setCurrentIndex((prev) => (prev === 0 ? recepti.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setDirection("right");
    setCurrentIndex((prev) => (prev === recepti.length - 1 ? 0 : prev + 1));
  };

  const getVisibleRecepti = () => {
    if (recepti.length === 0) return [];
    const result = [];
    for (let i = 0; i < visibleCards; i++) {
      result.push(recepti[(currentIndex + i) % recepti.length]);
    }
    return result;
  };

  return (
    <div className={styles.carouselWrapper}>
      <button className={styles.navButton} onClick={handlePrev}>
        <FaChevronLeft />
      </button>

      <div className={styles.carouselViewport}>
        <div
          className={`${styles.carouselContainer} ${
            direction === "right"
              ? styles.slideRight
              : direction === "left"
              ? styles.slideLeft
              : ""
          }`}
          onAnimationEnd={() => setDirection(null)}
        >
          {getVisibleRecepti().map((recept, index) => (
            <div
              key={index}
              className={styles.card}
              onClick={() =>
                navigate(`/recept/${createSlug(recept.Naziv)}`)
              }
            >
              <img
                src={recept.SlikaRecepta || "https://thecrites.com/sites/all/modules/cookbook/theme/images/default-recipe-big.png"}
                alt={recept.Naziv}
              />
              <h3>{recept.Naziv}</h3>
              <p>
                <b>Vreme pripreme:</b> {recept.Vreme} min
              </p>
              <p className={styles.opis}>{recept.KratakOpis || "Nema opisa"}</p>
            </div>
          ))}
        </div>
      </div>

      <button className={styles.navButton} onClick={handleNext}>
        <FaChevronRight />
      </button>
    </div>
  );
};

export default ReceptCarousel;
