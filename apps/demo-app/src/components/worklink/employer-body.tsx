import type { TabId } from "@/lib/worklink/types";
import { CompanyView, EmployerDash, PostJob } from "./employer";

export default function EmployerBody({ tab }: { tab: TabId }) {
  if (tab === "post") return <PostJob />;
  if (tab === "company") return <CompanyView />;
  return <EmployerDash />;
}
