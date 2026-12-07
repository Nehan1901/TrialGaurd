import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Dossier } from "../../../components/files";
import styles from "../../../components/index.module.css";
import { subscriptions } from "../../../demo/subscriptions";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return subscriptions.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: subscriptions.find((record) => record.id === id)?.name ?? "Subscription" };
}

export default async function SubscriptionPage({ params }: Props) {
  const { id } = await params;
  const record = subscriptions.find((record) => record.id === id);
  if (!record) notFound();

  return (
    <div className={styles.detail}>
      <Link href="/subscriptions" className={styles.textLink}>‹ All subscriptions</Link>
      <Dossier record={record} />
    </div>
  );
}
