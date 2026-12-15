import type { TabId } from "@/lib/worklink/types";
import { OverviewView, ReportsView, ReviewView, VerifyView } from "./admin";

export default function AdminBody({ tab }: { tab: TabId }) {
  if (tab === "reports") return <ReportsView />;
  if (tab === "verify") return <VerifyView />;
  if (tab === "overview") return <OverviewView />;
  return <ReviewView />;
}
