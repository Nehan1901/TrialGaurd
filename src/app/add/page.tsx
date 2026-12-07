import type { Metadata } from "next";
import Link from "next/link";
import { DraftForm } from "../../components/draft-form";
import { PageHeading } from "../../components/files";
import styles from "../../components/index.module.css";

export const metadata: Metadata = { title: "File a subscription" };

export default function AddPage() {
  return (
    <div className={styles.entryLayout}>
      <div>
        <Link className={styles.textLink} href="/subscriptions">‹ All subscriptions</Link>
        <PageHeading title="File a subscription" />
        <p className={styles.editorial}>Use sample details to see what a subscription record looks like. This form previews a record on this page.</p>
      </div>
      <DraftForm />
    </div>
  );
}
