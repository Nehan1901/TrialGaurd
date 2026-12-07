import type { Metadata } from "next";
import { Directory } from "../../components/directory";
import { PageHeading } from "../../components/files";
import { subscriptions } from "../../demo/subscriptions";

export const metadata: Metadata = { title: "Subscriptions" };

export default function SubscriptionsPage() {
  return (
    <>
      <PageHeading title="Subscriptions" context="Sample directory" />
      <Directory records={subscriptions} />
    </>
  );
}
