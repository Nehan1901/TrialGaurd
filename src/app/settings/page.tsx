import type { Metadata } from "next";
import { Appearance } from "../../components/appearance";
import { PageHeading } from "../../components/files";
import styles from "../../components/index.module.css";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeading title="Settings" />
      <div className={styles.settings}>
        <section aria-labelledby="appearance-heading">
          <h2 id="appearance-heading">Appearance</h2>
          <Appearance />
        </section>
        <section aria-labelledby="availability-heading">
          <h2 id="availability-heading">Available in this preview</h2>
          <dl className={styles.settingsList}>
            <div><dt>Records</dt><dd>Sample files and a local form preview. Saving and editing are unavailable.</dd></div>
            <div><dt>Reminders</dt><dd>Scheduling is unavailable.</dd></div>
            <div><dt>Accounts and sync</dt><dd>Unavailable.</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
