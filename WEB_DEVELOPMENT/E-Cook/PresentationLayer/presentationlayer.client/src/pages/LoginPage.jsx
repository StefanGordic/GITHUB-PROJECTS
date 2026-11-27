import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "../styles/LoginPage.module.scss";
import image1 from "../img/logoPic.png";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    try {
      const response = await fetch("http://localhost:5103/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("userId", data.userId); 
        navigate("/");
      } else {
        setError(data.message || "Login failed");
      }
    } catch (err) {
      setError("Server error");
    }
  };

  return (
    <section>
      <div className={styles.wholepage}>
        <div className={styles.loginforma}>
          <div className={styles.logo}>
            <img src={image1} alt="logo" />
          </div>
          <h1>Sign In</h1>
          <form className={styles.formaLogin} onSubmit={handleSubmit}>
            <div className={styles.forma1}>
              <h3>
                <label htmlFor="email">Email:</label>
              </h3>
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className={styles.forma2}>
              <h3>
                <label htmlFor="password">Password: </label>
              </h3>
              <input
                type="password"
                id="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p style={{ color: "red", marginTop: "0.5rem" }}>{error}</p>
            )}

            <div className={styles.signindugme}>
              <button type="submit">Sign In</button>
            </div>
          </form>
          <br />
          <p>Need an Account?</p>
          <div className={styles.logindugme}>
            <Link to="/register">Sign Up</Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
