import { notFound } from "next/navigation";
import { Overview } from "../../../components/overview";
import { Directory } from "../../../components/directory";
import { FilePage } from "../../../components/file-page";
import { AddFile } from "../../../components/draft-form";
import { SettingsPage } from "../../../components/settings";

export function generateStaticParams() {
  return [[], ["subscriptions"], ["subscriptions", "file"], ["add"], ["settings"]].map(path => ({ path }));
}

export default async function Demo({ params }: { params: Promise<{ path?: string[] }> }) {
  switch ((await params).path?.join("/") ?? "") {
    case "": return <Overview />;
    case "subscriptions": return <Directory />;
    case "subscriptions/file": return <FilePage />;
    case "add": return <AddFile />;
    case "settings": return <SettingsPage />;
    default: notFound();
  }
}
