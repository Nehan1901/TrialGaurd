import { PageHeading } from "../components/files";
import { Overview } from "../components/overview";
import { demoDate, subscriptions } from "../demo/subscriptions";

export default function Home() {
  return (
    <>
      <PageHeading title="What’s coming up" context={demoDate} />
      <Overview records={subscriptions} />
    </>
  );
}
