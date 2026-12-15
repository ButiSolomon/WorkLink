import { createContext, useContext } from "react";
import type { FlagKind, TabId, TradeKind } from "@/lib/worklink/types";

export type SheetState =
  | { kind: "job"; id: string }
  | { kind: "apply"; id: string }
  | { kind: "report"; id: string }
  | { kind: "quick" }
  | { kind: "notes" }
  | { kind: "applicants"; id: string }
  | { kind: "cv"; appId: string }
  | { kind: "reject"; id: string }
  | { kind: "trade"; id: string }
  | { kind: "need"; trade?: TradeKind }
  | { kind: "flag"; target: FlagKind; refId: string; label: string }
  | { kind: "wa"; jobId?: string }
  | { kind: "course"; id: string };

export type SheetApi = {
  openJob: (id: string) => void;
  openApply: (id: string) => void;
  openReport: (id: string) => void;
  openQuick: () => void;
  openNotes: () => void;
  openApplicants: (id: string) => void;
  openCv: (appId: string) => void;
  openReject: (id: string) => void;
  openTrade: (id: string) => void;
  openNeed: (trade?: TradeKind) => void;
  openFlag: (target: FlagKind, refId: string, label: string) => void;
  // WhatsApp preview: alerts for the person, or one job when jobId is given.
  openWa: (jobId?: string) => void;
  openCourse: (id: string) => void;
  close: () => void;
  go: (tab: TabId) => void;
};

export const SheetCtx = createContext<SheetApi | null>(null);

export function useSheet() {
  const value = useContext(SheetCtx);
  if (!value) throw new Error("Sheet context missing");
  return value;
}
