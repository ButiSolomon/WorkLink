import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TOWNS, TRADE_KINDS } from "@/lib/worklink/constants";
import { readDocFile } from "@/lib/worklink/docs";
import { t } from "@/lib/worklink/i18n";
import { idInfo, needsPolice, papersFor } from "@/lib/worklink/local";
import { useWorklink } from "@/lib/worklink/store";
import type { TradeKind } from "@/lib/worklink/types";
import { Card, fieldClass, Field, Page, WhatsAppIcon } from "./bits";
import { PhotoUploader, VoiceRecorder } from "./media";
import { tradeName } from "./trades";

const TOTAL = 6;

// Reads a photo (or PDF for certificates) into a small data URL, kept on this phone only.
export async function readProof(file: File, allowPdf: boolean): Promise<string | null> {
  if (file.type === "application/pdf" && !allowPdf) return null;
  const res = await readDocFile(file, "proof", true);
  return res.ok ? res.doc.data : null;
}

export function UploadButton({ label, done, accept, capture, onFile }: { label: string; done: boolean; accept: string; capture?: "user" | "environment"; onFile: (f: File) => void }) {
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <label className={done
      ? "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-teal bg-teal-soft px-4 font-semibold text-teal"
      : "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-teal px-4 font-semibold text-on-teal"}>
      {done ? <><Check className="size-4" aria-hidden="true" /> {t(lang, "suUploaded")}</> : label}
      <input
        type="file"
        accept={accept}
        capture={capture}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </label>
  );
}

export function SignupView() {
  const mine = useWorklink((s) => s.myTrade);
  const lang = useWorklink((s) => s.prefs.lang);
  const confirmPhone = useWorklink((s) => s.confirmPhone);
  const signupTrade = useWorklink((s) => s.signupTrade);
  const [step, setStep] = useState(mine.phoneOk ? 2 : 1);
  const [phone, setPhone] = useState(mine.phone);
  const [sent, setSent] = useState("");
  const [code, setCode] = useState("");
  const [method, setMethod] = useState<"whatsapp" | "email" | "sms">("whatsapp");
  const [email, setEmail] = useState(mine.email);
  const [waOpened, setWaOpened] = useState(false);
  const [idNumber, setIdNumber] = useState("");
  const [selfie, setSelfie] = useState(mine.selfie);
  const [idPhoto, setIdPhoto] = useState(mine.idPhoto);
  const [custom, setCustom] = useState(mine.custom);
  const [name, setName] = useState(mine.name);
  const [trade, setTrade] = useState<TradeKind>(mine.trade);
  const [town, setTown] = useState(mine.town);
  const [areas, setAreas] = useState<string[]>(mine.areas.length ? mine.areas : [mine.town]);
  const [years, setYears] = useState(mine.years);
  const [about, setAbout] = useState(mine.about);
  const [refs, setRefs] = useState(mine.refs.length ? mine.refs : [{ name: "", phone: "" }, { name: "", phone: "" }]);
  const [policeDoc, setPoliceDoc] = useState(mine.policeDoc);
  const [papersDoc, setPapersDoc] = useState(mine.papersDoc);
  const [consents, setConsents] = useState(mine.consents);

  const info = idInfo(idNumber);
  const idOk = Boolean(info && info.age >= 18);
  const goodRefs = refs.filter((r) => r.name.trim() && r.phone.replace(/\D/g, "").length >= 9);
  const home = needsPolice(trade);
  const canNext =
    step === 1 ? mine.phoneOk :
    step === 2 ? idOk && Boolean(selfie) && Boolean(idPhoto) :
    step === 3 ? Boolean(name.trim() && about.trim() && areas.length && (trade !== "other" || custom.trim())) :
    step === 6 ? consents.terms && (!goodRefs.length || consents.idCheck) && (!policeDoc || consents.police) :
    true;

  async function proof(file: File, set: (v: string) => void, pdf: boolean) {
    const data = await readProof(file, pdf);
    if (!data) toast(t(lang, "typeFail"));
    else set(data);
  }

  function finish() {
    signupTrade({
      name, phone, idNumber, selfie, idPhoto, trade, custom, town, areas, years, about,
      refs: goodRefs.length >= 2 ? goodRefs : [],
      policeDoc: consents.police ? policeDoc : "",
      papersDoc,
      consents,
    });
    toast(t(lang, "suDone"));
    window.scrollTo({ top: 0 });
  }

  const stepTitle = t(lang, `su${step}` as "su1");

  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "suTitle")}</h1>
      <p className="text-muted">{t(lang, "suIntro")}</p>
      <ol className="flex gap-1" aria-label={t(lang, "suStep", { n: step, total: TOTAL })}>
        {Array.from({ length: TOTAL }, (_, i) => (
          <li key={i} className={i < step ? "h-1.5 flex-1 rounded-full bg-teal" : "h-1.5 flex-1 rounded-full bg-line"} />
        ))}
      </ol>
      <Card>
        <p className="text-xs font-bold tracking-wide text-teal uppercase">{t(lang, "suStep", { n: step, total: TOTAL })}</p>
        <h2 className="font-display text-2xl font-extrabold">{stepTitle}</h2>

        {step === 1 ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted">{t(lang, "su1Help")}</p>
            <Field label={t(lang, "phone")}>
              <input className={fieldClass} inputMode="tel" value={phone} disabled={mine.phoneOk} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            {mine.phoneOk ? (
              <p className="flex items-center gap-2 font-semibold text-teal">
                <Check className="size-5" aria-hidden="true" /> {t(lang, mine.phoneVia === "email" ? "suEmailOk" : "suPhoneOk")}
              </p>
            ) : (
              <>
                <div className="grid gap-2" role="radiogroup" aria-label={t(lang, "suHow")}>
                  <p className="text-sm font-semibold">{t(lang, "suHow")}</p>
                  {(["whatsapp", "email", "sms"] as const).map((m) => (
                    <label key={m} className={m === "sms" ? "flex min-h-11 items-start gap-3 rounded-xl border border-line p-3 text-sm opacity-60" : "pick flex min-h-11 items-start gap-3 rounded-xl border border-line p-3 text-sm"}>
                      <input type="radio" name="how" className="mt-0.5 size-5 accent-teal" disabled={m === "sms"} checked={method === m} onChange={() => { setMethod(m); setSent(""); setCode(""); }} />
                      <span>
                        <b>{t(lang, m === "whatsapp" ? "suWa" : m === "email" ? "suEmail" : "suSms")}</b>
                        <span className="block text-muted">{t(lang, m === "whatsapp" ? "suWaHelp" : m === "email" ? "suEmailHelp" : "suSmsHelp")}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {method === "whatsapp" ? (
                  <div className="grid gap-2 rounded-xl bg-bg p-3">
                    {!sent ? (
                      <div>
                        <Button disabled={phone.replace(/\D/g, "").length < 10} onClick={() => setSent(String(1000 + Math.floor(Math.random() * 9000)))}>{t(lang, "suGetCode")}</Button>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm">{t(lang, "suWaSend", { c: sent })}</p>
                        <a
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa"
                          href={`https://wa.me/?text=${encodeURIComponent(`VERIFY ${sent}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setWaOpened(true)}
                        >
                          <WhatsAppIcon /> {t(lang, "suWaOpen")}
                        </a>
                        <p className="text-xs text-muted">{t(lang, "suWaDemo")}</p>
                        <Button variant={waOpened ? "primary" : "plain"} onClick={() => { confirmPhone("whatsapp", phone, ""); toast(t(lang, "suPhoneOk")); }}>
                          {t(lang, "suWaSent")}
                        </Button>
                      </>
                    )}
                  </div>
                ) : null}
                {method === "email" ? (
                  <div className="grid gap-2 rounded-xl bg-bg p-3">
                    <Field label={t(lang, "email")}>
                      <input className={fieldClass} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </Field>
                    {!sent ? (
                      <div>
                        <Button disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)} onClick={() => setSent(String(1000 + Math.floor(Math.random() * 9000)))}>{t(lang, "suSendEmail")}</Button>
                      </div>
                    ) : (
                      <>
                        <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm">{t(lang, "suDemoEmailCode", { c: sent })}</p>
                        <div className="flex flex-wrap items-end gap-2">
                          <Field label={t(lang, "suCode")}>
                            <input className={`${fieldClass} w-32 tracking-[0.3em]`} inputMode="numeric" maxLength={4} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
                          </Field>
                          <Button onClick={() => {
                            if (code === sent) { confirmPhone("email", phone, email); toast(t(lang, "suEmailOk")); }
                            else toast(t(lang, "suCodeWrong"));
                          }}>{t(lang, "suConfirm")}</Button>
                        </div>
                        <p className="text-xs text-muted">{t(lang, "suEmailNote")}</p>
                      </>
                    )}
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted">{t(lang, "su2Help")}</p>
            <Field label={t(lang, "suIdNumber")}>
              <input className={fieldClass} inputMode="numeric" maxLength={13} autoComplete="off" value={idNumber} onChange={(e) => setIdNumber(e.target.value.replace(/\D/g, ""))} placeholder="13 digits" />
            </Field>
            {idNumber.length === 13 && !info ? <p className="text-sm text-danger">{t(lang, "suIdBad")}</p> : null}
            {info && info.age < 18 ? <p className="text-sm text-danger">{t(lang, "suUnder18")}</p> : null}
            {info && info.age >= 18 ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-teal">
                <Check className="size-4" aria-hidden="true" />
                {t(lang, "suIdInfo", { dob: info.dob, sex: info.sex, cit: t(lang, info.citizen ? "suCitizen" : "suResident") })}
              </p>
            ) : null}
            <p className="text-xs text-muted">{t(lang, "suIdKept")}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid content-start gap-2 rounded-xl border border-line p-3">
                <b className="text-sm">{t(lang, "suIdPhoto")}</b>
                <p className="text-xs text-muted">{t(lang, "suIdPhotoHelp")}</p>
                {idPhoto ? <img src={idPhoto} alt={t(lang, "suIdPhoto")} className="h-24 w-auto justify-self-start rounded-lg object-cover" /> : null}
                <UploadButton label={t(lang, "suUpload")} done={Boolean(idPhoto)} accept="image/*" capture="environment" onFile={(f) => void proof(f, setIdPhoto, false)} />
              </div>
              <div className="grid content-start gap-2 rounded-xl border border-line p-3">
                <b className="text-sm">{t(lang, "suTakeSelfie")}</b>
                <p className="text-xs text-muted">{t(lang, "suSelfieHelp")}</p>
                {selfie ? <img src={selfie} alt={t(lang, "suSelfieOk")} className="h-24 w-auto justify-self-start rounded-lg object-cover" /> : null}
                <UploadButton label={t(lang, "suTakeSelfie")} done={Boolean(selfie)} accept="image/*" capture="user" onFile={(f) => void proof(f, setSelfie, false)} />
              </div>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-3">
            <Field label={t(lang, "fullName")}><input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t(lang, "tradeLabel")}>
                <select className={fieldClass} value={trade} onChange={(e) => setTrade(e.target.value as TradeKind)}>
                  {TRADE_KINDS.map((k) => <option key={k} value={k}>{tradeName(lang, k)}</option>)}
                </select>
              </Field>
              <Field label={t(lang, "yearsLabel")}><input className={fieldClass} type="number" min={0} max={60} inputMode="numeric" value={years} onChange={(e) => setYears(Math.max(0, Number(e.target.value) || 0))} /></Field>
            </div>
            {trade === "other" ? (
              <Field label={t(lang, "otherWhat")}>
                <input className={fieldClass} value={custom} maxLength={40} placeholder={t(lang, "otherWhatPh")} onChange={(e) => setCustom(e.target.value)} />
              </Field>
            ) : null}
            {home ? <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm">{t(lang, "suHomeNote")}</p> : null}
            <Field label={t(lang, "town")}>
              <select className={fieldClass} value={town} onChange={(e) => { setTown(e.target.value); if (!areas.includes(e.target.value)) setAreas([...areas, e.target.value]); }}>
                {TOWNS.map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-semibold">{t(lang, "suAreas")}</legend>
              <div className="flex flex-wrap gap-2">
                {TOWNS.map((x) => (
                  <label key={x} className="pick inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-3 text-sm">
                    <input type="checkbox" className="size-4 accent-teal" checked={areas.includes(x)} onChange={(e) => setAreas(e.target.checked ? [...areas, x] : areas.filter((a) => a !== x))} />
                    {x}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label={t(lang, "aboutWork")}><textarea className={`${fieldClass} min-h-24`} maxLength={300} value={about} onChange={(e) => setAbout(e.target.value)} /></Field>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-4">
            <p className="text-sm text-muted">{t(lang, "su4Help")}</p>
            <div className="grid gap-2">
              <h3 className="font-display text-lg font-semibold">{t(lang, "photosTitle")}</h3>
              <PhotoUploader />
            </div>
            <div className="grid gap-2">
              <h3 className="font-display text-lg font-semibold">{t(lang, "voiceTitle")}</h3>
              <VoiceRecorder />
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-4">
            <p className="text-sm text-muted">{t(lang, "su5Help")}</p>
            <fieldset className="grid gap-2">
              <legend className="font-display text-lg font-semibold">{t(lang, "suRefs")}</legend>
              <p className="text-sm text-muted">{t(lang, "suRefsHelp")}</p>
              {refs.map((r, i) => (
                <div key={i} className="grid grid-cols-2 gap-2">
                  <input className={fieldClass} aria-label={`${t(lang, "suRefName")} ${i + 1}`} placeholder={t(lang, "suRefName")} value={r.name} onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  <input className={fieldClass} aria-label={`${t(lang, "suRefPhone")} ${i + 1}`} placeholder={t(lang, "suRefPhone")} inputMode="tel" value={r.phone} onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
                </div>
              ))}
            </fieldset>
            <div className="grid gap-2">
              <h3 className="font-display text-lg font-semibold">{t(lang, "suPolice")}</h3>
              <p className="text-sm text-muted">{t(lang, "suPoliceHelp")}</p>
              {home ? <p className="text-sm font-semibold text-amber">{t(lang, "suPoliceNeeded")}</p> : null}
              <div><UploadButton label={t(lang, "suUpload")} done={Boolean(policeDoc)} accept="image/*,application/pdf" onFile={(f) => void proof(f, setPoliceDoc, true)} /></div>
            </div>
            <div className="grid gap-2">
              <h3 className="font-display text-lg font-semibold">{t(lang, "suPapers")}</h3>
              <p className="text-sm text-muted">{papersFor(trade)}</p>
              <div><UploadButton label={t(lang, "suUpload")} done={Boolean(papersDoc)} accept="image/*,application/pdf" onFile={(f) => void proof(f, setPapersDoc, true)} /></div>
            </div>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted">{t(lang, "su6Help")}</p>
            <Tick checked={consents.terms} onChange={(v) => setConsents({ ...consents, terms: v })} label={t(lang, "suConsentTerms")} />
            <Tick checked={consents.idCheck} onChange={(v) => setConsents({ ...consents, idCheck: v })} label={t(lang, "suConsentId")} />
            {policeDoc ? <Tick checked={consents.police} onChange={(v) => setConsents({ ...consents, police: v })} label={t(lang, "suConsentPolice")} /> : null}
            <p className="rounded-xl bg-teal-soft px-3 py-2 text-sm">{t(lang, "suFree")}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-2">
          {step > 1 ? <Button variant="plain" onClick={() => setStep(step - 1)}>{t(lang, "suBack")}</Button> : null}
          {step < TOTAL ? (
            <Button disabled={!canNext} onClick={() => { setStep(step + 1); window.scrollTo({ top: 0 }); }}>
              {t(lang, "suNext")}
            </Button>
          ) : (
            <Button disabled={!canNext} onClick={finish}>{t(lang, "suFinish")}</Button>
          )}
        </div>
      </Card>
    </Page>
  );
}

function Tick({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-11 items-start gap-3 text-sm">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-teal" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
