import { redirect } from "next/navigation";

// Temporary compatibility bridge while Document Studio is migrated into this app.
// Keep the existing production tool reachable until its workflows and data contracts
// are ported and verified here.
export default function DocumentBuilderPage() {
  redirect("https://ferguson-law.jsupremetech.online/");
}
