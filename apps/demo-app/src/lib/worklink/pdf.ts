import type { CV, Me } from "./types";

type JsPDF = import("jspdf").jsPDF;

function build(Js: typeof import("jspdf").jsPDF, me: Me, cv: CV, certs: number) {
  const doc: JsPDF = new Js({ unit: "mm", format: "a4" });
  const navy: [number, number, number] = [11, 31, 58];
  const teal: [number, number, number] = [10, 124, 120];
  const grey: [number, number, number] = [91, 104, 128];
  const ink: [number, number, number] = [23, 32, 51];
  const L = 18;
  const W = 174;
  let y = 20;
  const need = (h: number) => {
    if (y + h > 280) {
      doc.addPage();
      y = 20;
    }
  };
  const text = (str: string, size: number, color: [number, number, number], style: "normal" | "bold" = "normal", gap = 1.5) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const raw = doc.splitTextToSize(String(str), W);
    const lines = Array.isArray(raw) ? raw : [raw];
    need(lines.length * size * 0.42);
    doc.text(lines, L, y);
    y += lines.length * size * 0.42 + gap;
  };
  if (cv.template === "modern") {
    doc.setFillColor(...navy);
    doc.rect(0, 0, 210, 36, "F");
    y = 17;
    text(me.name, 22, [255, 255, 255], "bold", 1);
    text(`${me.town}, Mpumalanga · ${me.phone} · ${me.email}`, 10, [200, 214, 230]);
    y = 46;
  } else {
    text(me.name, 22, cv.template === "simple" ? ink : navy, "bold", 1);
    text(`${me.town}, Mpumalanga · ${me.phone} · ${me.email}`, 10, grey, "normal", 4);
  }
  const head = (h: string) => {
    y += 3;
    need(12);
    const color = cv.template === "simple" ? ink : teal;
    text(h.toUpperCase(), 10, color, "bold", 0.5);
    doc.setDrawColor(...color);
    doc.setLineWidth(0.4);
    doc.line(L, y, L + W, y);
    y += 4;
  };
  if (cv.objective) {
    head("Career objective");
    text(cv.objective, 10.5, ink);
  }
  if (cv.education.length) {
    head("Education");
    for (const e of cv.education) {
      text(e.what || "—", 11, ink, "bold", 0.5);
      text([e.where, e.year].filter(Boolean).join(" · "), 10, grey, "normal", 2.5);
    }
  }
  if (cv.experience.length) {
    head("Experience");
    for (const e of cv.experience) {
      text(e.role || "—", 11, ink, "bold", 0.5);
      text([e.org, e.years].filter(Boolean).join(" · "), 10, grey, "normal", 0.8);
      if (e.did) text(e.did, 10.5, ink, "normal", 2.5);
    }
  }
  if (cv.skills) {
    head("Skills and languages");
    text(cv.skills, 10.5, ink);
  }
  const refs = cv.references.filter((r) => r.name);
  head("References");
  if (refs.length) {
    for (const r of refs) {
      text(r.name, 11, ink, "bold", 0.5);
      text([r.rel, r.phone].filter(Boolean).join(" · "), 10, grey, "normal", 2.5);
    }
  } else text("Available on request.", 10.5, ink);
  if (certs) {
    head("Certificates");
    text(`${certs} certificate copy(ies) available, sent with applications on Lekwa WorkLink.`, 10.5, ink);
  }
  doc.setFontSize(8);
  doc.setTextColor(...grey);
  doc.text("CV made free on Lekwa WorkLink. Never pay anyone for a job.", L, 290);
  return doc;
}

export async function downloadCvPdf(me: Me, cv: CV, certs: number) {
  const { jsPDF } = await import("jspdf");
  const doc = build(jsPDF, me, cv, certs);
  const safe = (me.name || "My CV").replace(/[^\w\s-]+/g, "").trim() || "CV";
  doc.save(`${safe} CV.pdf`);
}
