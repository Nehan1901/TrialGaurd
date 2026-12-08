import { IndexLink as Link } from "../components/workspace";
import { PageHeading } from "../components/files";
import styles from "../components/index.module.css";

export default function NotFound() {
  return (
    <>
      <PageHeading title="Page unavailable" />
      <div className={styles.empty}>
        <p>Browse the directory to find a saved file.</p>
        <Link className={styles.textLink} href="/subscriptions">View subscriptions</Link>
      </div>
    </>
  );
}
