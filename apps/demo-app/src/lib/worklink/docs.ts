import { DOCS_KEY } from "./constants";
import type { Doc } from "./types";

export function loadDocs(): Doc[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(DOCS_KEY) || "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((d): d is Doc => {
      if (!d || typeof d !== "object") return false;
      const doc = d as Doc;
      return typeof doc.id === "string" && typeof doc.data === "string" && (doc.type === "pdf" || doc.type === "img");
    });
  } catch {
    return [];
  }
}

export function writeDocs(docs: Doc[]) {
  localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
}

export function clearDocs() {
  localStorage.removeItem(DOCS_KEY);
}

export function readDocFile(
  file: File,
  kind: string,
  dataSaver: boolean,
): Promise<{ ok: true; doc: Omit<Doc, "id"> } | { ok: false; error: "pdfBig" | "typeFail" | "readFail" }> {
  if (file.type === "application/pdf") {
    if (file.size > 900 * 1024) return Promise.resolve({ ok: false, error: "pdfBig" });
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve({ ok: true, doc: { type: "pdf", data: String(reader.result), size: file.size, name: file.name, kind } });
      reader.onerror = () => resolve({ ok: false, error: "readFail" });
      reader.readAsDataURL(file);
    });
  }
  if (!file.type.startsWith("image/")) return Promise.resolve({ ok: false, error: "typeFail" });
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = dataSaver ? 800 : 1100;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve({ ok: false, error: "readFail" });
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const data = canvas.toDataURL("image/jpeg", dataSaver ? 0.6 : 0.72);
      resolve({
        ok: true,
        doc: { type: "img", data, size: Math.round(data.length * 0.75), name: file.name, kind },
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ ok: false, error: "readFail" });
    };
    img.src = url;
  });
}
