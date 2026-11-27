import { Link } from "react-router-dom"
import styles from "../styles/PageNotFound.module.scss"; 

const PageNotFound = () => {
    return (
        <section className={styles.missingsection}>
            <div className={styles.missingstrana}>
                    <h1>Oops!</h1>
                    <p>Page Not Found</p>
                    <div className={styles.flexGrow}>
                        <Link to="/">Visit Our Homepage</Link>
                    </div>
            </div>
        </section>
    )
}

export default PageNotFound
