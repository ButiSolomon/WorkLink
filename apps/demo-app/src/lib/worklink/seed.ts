import type { Application, Badges, Check, Course, Data, Employer, Job, JobStatus, JobType, Need, Photo, Review, Trade, TradeKind } from "./types";
import { day, uid } from "./format";

function J(
  id: string,
  employerId: string,
  title: string,
  town: string,
  type: JobType,
  cat: string,
  min: number,
  max: number,
  close: number,
  featured: boolean,
  desc: string,
  reqs: string,
  qual: string,
  status: JobStatus = "published",
  posted = -3,
): Job {
  return {
    id,
    employerId,
    title,
    town,
    type,
    category: cat,
    salaryMin: min,
    salaryMax: max,
    closing: day(close),
    featured,
    desc,
    reqs,
    qual,
    status,
    posted: day(posted),
  };
}

export function seed(): Data {
  const now = new Date().toISOString();
  const employers: Employer[] = [
    { id: "e1", name: "Lekwa Dairy (demo)", town: "Standerton", industry: "Agriculture", verified: true, plan: "featured" },
    { id: "e2", name: "Standerton Spar (demo)", town: "Standerton", industry: "Retail", verified: true, plan: "starter" },
    { id: "e3", name: "Gert Sibande Skills Centre (demo)", town: "Sakhile", industry: "Education and training", verified: true, plan: "pro" },
    { id: "e4", name: "Morgenzon Transport (demo)", town: "Morgenzon", industry: "Logistics", verified: false, plan: "starter" },
  ];
  const jobs: Job[] = [
    J("j1", "e1", "General Worker (Dairy)", "Standerton", "full_time", "Agriculture and Farming", 4800, 5500, 8, true,
      "Help with milking, feeding and cleaning on a working dairy farm outside Standerton. Early starts, transport from Sakhile provided.",
      "Able to do physical work. Farm experience is a plus but not required.", "No formal qualification", "published", -4),
    J("j2", "e2", "Cashier", "Standerton", "part_time", "Retail and Sales", 3200, 0, 9, false,
      "Serve customers at the till, handle cash and card payments and keep the front of store tidy. Weekend shifts.",
      "Matric. Good with numbers and friendly with customers.", "Matric (Grade 12)", "published", -1),
    J("j3", "e3", "Electrical Learnership (NQF 2)", "Sakhile", "learnership", "Learnerships and Internships", 2500, 2500, 14, true,
      "12-month learnership with a monthly stipend. Classroom training plus workplace practice with local electricians.",
      "Matric with Maths or Maths Literacy. Age 18 to 35. Unemployed.", "Matric (Grade 12)", "published", -5),
    J("j4", "e3", "Admin Intern", "Standerton", "internship", "Admin and Office", 3000, 3000, 21, false,
      "Support the office team with filing, data capture, phones and learner records.",
      "Matric. Basic computer skills (Word, Excel, email).", "Matric (Grade 12)", "published", -2),
    J("j5", "e1", "Tractor Driver", "Standerton", "contract", "Agriculture and Farming", 6500, 7500, 6, false,
      "Six-month contract for planting season. Operate and do daily checks on tractors and implements.",
      "Valid Code 8 or higher licence. At least 1 year tractor experience.", "No formal qualification"),
    J("j6", "e4", "Code 10 Truck Driver", "Morgenzon", "full_time", "Transport and Logistics", 9000, 11000, 10, false,
      "Deliver goods between Morgenzon, Standerton and Ermelo.", "Valid Code 10 (C1) licence and PrDP.", "Grade 10", "pending_review"),
    J("j7", "e2", "Shelf Packer", "Standerton", "temporary", "Retail and Sales", 2800, 3000, 2, false,
      "Festive season packing and stock counts. December to mid-January.", "Reliable and on time.", "No formal qualification", "published", 0),
    J("j8", "e1", "Farm office assistant", "Standerton", "full_time", "Admin and Office", 5200, 6000, 12, false,
      "Capture milk records, file invoices and answer the farm office phone. Weekdays. Transport from Sakhile on the staff bakkie.",
      "A certificate in office admin or bookkeeping. Computer skills. Farm experience is not required.", "Certificate", "published", -2),
    J("j9", "e4", "Loader", "Morgenzon", "temporary", "Transport and Logistics", 3000, 3400, 5, false,
      "Load and unload delivery trucks at the Morgenzon yard. Day shift.",
      "Physically fit. Steel-toe boots. No experience needed.", "No formal qualification", "published", -1),
    J("j10", "e1", "Seasonal maize harvest hands", "Lekwa farms", "temporary", "Agriculture and Farming", 3200, 3600, 7, false,
      "Help bring in the maize harvest on farms outside Standerton. Daily pick-up at Sakhile taxi rank.",
      "Physically fit. No experience needed. Bring a hat and water bottle.", "No formal qualification", "published", -1),
  ];
  const j4 = jobs.find((j) => j.id === "j4");
  if (j4) Object.assign(j4, { applyUrl: "https://example.com/careers/admin-intern", extClicks: 7 });
  const app = (id: string, jobId: string, applicantId: string, status: Application["status"], cover: string): Application => ({
    id,
    jobId,
    applicantId,
    status,
    cover,
    notes: "",
    history: status === "submitted"
      ? [{ s: "submitted", at: now }]
      : [{ s: "submitted", at: now }, { s: status, at: now }],
  });
  // Badge shorthand, in order basic, id, police, papers: o = checked, p = pending, - = not sent.
  const B = (code: string): Badges => {
    const c = (ch: string | undefined): Check => (ch === "o" ? "ok" : ch === "p" ? "pending" : "none");
    return { basic: c(code[0]), id: c(code[1]), police: c(code[2]), papers: c(code[3]) };
  };
  const rv = (id: string, by: string, stars: number, text: string, ago: number): Review => ({
    id, by, stars, text, at: new Date(Date.now() - ago * 86_400_000).toISOString(),
  });
  const ph = (id: string, ...captions: string[]): Photo[] => captions.map((caption, i) => ({ id: `${id}p${i}`, caption }));
  const tr = (
    id: string, name: string, trade: TradeKind, town: string, phone: string, about: string, years: number,
    checks: string, photos: string[], voiceText: string, reviews: Review[],
  ): Trade => ({ id, name, trade, town, phone, about, years, plan: "listed", badges: B(checks), photos: ph(id, ...photos), voiceText, reviews });
  const trades: Trade[] = [
    tr("t1", "Sipho Mahlangu", "plumber", "Standerton", "082 000 0142", "Leaks, blocked drains, geysers and toilet fittings. Same-day call-outs in Standerton.", 11, "oooo",
      ["New geyser fitted, Meyerville", "Kitchen sink and taps", "Burst pipe fixed"],
      "Sawubona, I am Sipho. I have been a plumber in Standerton for eleven years. I fix leaks, blocked drains and geysers, and I can come the same day.",
      [rv("t1r1", "Zanele, Standerton", 5, "Came the same day and fixed our geyser. Fair price.", 6), rv("t1r2", "Mr Botha, Standerton", 5, "Clean work, explained everything.", 20), rv("t1r3", "Lindiwe, Sakhile", 4, "Good job, came an hour late.", 41)]),
    tr("t2", "Thabo Nkosi", "electrician", "Sakhile", "071 000 0188", "House wiring, DB boards, prepaid meter faults and plug points.", 9, "oo-o",
      ["DB board replaced", "Outside lights", "New plug points"],
      "Hello, my name is Thabo. I am a qualified electrician in Sakhile with nine years of experience. I do house wiring, DB boards and prepaid meter faults. I give you a certificate of compliance when needed.",
      [rv("t2r1", "Mpho, Sakhile", 5, "Sorted our prepaid meter problem quickly.", 3), rv("t2r2", "Nandi, Standerton", 4, "Good work. Bring your own bulbs.", 30)]),
    tr("t3", "Lerato Dube", "electrician", "Standerton", "073 000 0160", "Lighting, stove points and small repairs. Weekends available.", 4, "o--p",
      ["Stove point installed"], "Hi, I am Lerato. I do lighting, stove points and small electrical repairs, and I am available on weekends.", []),
    tr("t4", "Jabu Mokoena", "welder", "Morgenzon", "082 000 0177", "Gates, burglar bars and farm repairs. I travel to Standerton.", 15, "oo--",
      ["Sliding gate", "Burglar bars", "Trailer repair"],
      "Good day, I am Jabu from Morgenzon. I have welded gates, burglar bars and farm equipment for fifteen years. I travel to Standerton and the farms.",
      [rv("t4r1", "Van der Merwe farm", 5, "Fixed our trailer and cattle gate in one day.", 12)]),
    tr("t5", "Nomsa Khumalo", "painter", "Standerton", "072 000 0133", "Interior and exterior painting for houses and small shops.", 6, "oo--",
      ["Spaza shop front", "Bedroom repaint"],
      "Hello, I am Nomsa. I paint houses and small shops, inside and outside. I help you choose colours and I leave the place clean.",
      [rv("t5r1", "Sibusiso, Sakhile", 5, "Our shop looks new. Customers noticed.", 9), rv("t5r2", "Anna, Standerton", 4, "Neat work, took one extra day.", 25)]),
    tr("t6", "Musa Zwane", "builder", "Sakhile", "071 000 0191", "Plastering, small rooms and crack repairs. I bring a helper.", 8, "oo--",
      ["Back room built", "Wall plastered", "Crack repairs"],
      "Sawubona, I am Musa, a builder in Sakhile. I build small rooms, plaster walls and fix cracks. I bring my own helper and tools.",
      [rv("t6r1", "Thoko, Sakhile", 4, "Good builder. Agree on the price for materials first.", 15)]),
    tr("t7", "Bongani Dlamini", "mechanic", "Thuthukani", "073 000 0120", "Bakkie and car servicing, brakes and batteries.", 7, "o---",
      ["Bakkie service"], "Hi, I am Bongani. I service bakkies and cars, and fix brakes and batteries in Thuthukani.", []),
    tr("t8", "Piet van Zyl", "plumber", "Lekwa farms", "082 000 0104", "Farm plumbing, borehole pumps and water tanks.", 20, "oo-o",
      ["Borehole pump", "JoJo tank stand"],
      "Goeie dag, I am Piet. I have done farm plumbing around Standerton for twenty years: borehole pumps, tanks and pipes.",
      [rv("t8r1", "Dairy farm, Lekwa", 5, "Knows borehole pumps very well.", 18)]),
    tr("t9", "Zodwa Shabangu", "cleaner", "Standerton", "072 000 0155", "House and office cleaning, ironing and move-out cleans. Own cleaning products.", 5, "ooo-",
      ["Move-out clean", "Office cleaning"],
      "Hello, my name is Zodwa. I clean houses and offices in Standerton. I do ironing and move-out cleaning and I bring my own products.",
      [rv("t9r1", "Karen, Standerton", 5, "Honest and very thorough. Now comes every Friday.", 4), rv("t9r2", "Small office, Standerton", 5, "Reliable every week.", 35)]),
    tr("t10", "Lucky Mthembu", "gardener", "Sakhile", "071 000 0166", "Grass cutting, garden clean-ups and refuse removal. Own brush cutter.", 3, "o-p-",
      ["Yard clean-up"], "Hi, I am Lucky from Sakhile. I cut grass, clean yards and remove garden refuse. I have my own brush cutter.",
      [rv("t10r1", "Gogo Ndlovu, Sakhile", 4, "Hard worker, friendly.", 7)]),
    tr("t11", "Precious Nhlapo", "cleaner", "Sakhile", "073 000 0147", "Deep cleaning, windows and carpets. Weekends too.", 2, "opo-",
      [], "Hello, I am Precious. I do deep cleaning, windows and carpets in Sakhile, also on weekends.", []),
    tr("t12", "Thoko Sibiya", "childminder", "Sakhile", "072 000 0171", "Looks after babies and small children in your home, day or evening. First aid trained.", 12, "oooo",
      ["Play corner"], "Sawubona, I am Thoko. I have looked after children in Sakhile for twelve years. I have first aid training and a police clearance.",
      [rv("t12r1", "Busi, Sakhile", 5, "Our kids love her. Always on time.", 10)]),
    { ...tr("t13", "Sizwe Mabena", "other", "Standerton", "073 000 0185", "Floor and wall tiling for bathrooms and kitchens. I can also fix loose tiles.", 6, "oo--",
      ["Bathroom floor", "Kitchen splashback"], "Hello, I am Sizwe, a tiler in Standerton. I tile bathrooms and kitchens and I fix loose tiles.",
      [rv("t13r1", "Johan, Standerton", 5, "Straight lines, cleaned up after.", 14)]), custom: "Tiler" },
  ];
  const needs: Need[] = [
    {
      id: "nd1", mine: false, name: "Mrs Dlamini", phone: "072 000 0111", kind: "plumber", town: "Sakhile", when: "today",
      details: "Kitchen tap is leaking and the sink drain is blocked.", at: new Date(Date.now() - 3_600_000).toISOString(),
      status: "open", quotes: [],
    },
    {
      id: "nd2", mine: false, name: "Standerton guest house", phone: "017 000 0123", kind: "electrician", town: "Standerton", when: "week",
      details: "Three plug points not working and outside light keeps tripping.", at: new Date(Date.now() - 7_200_000).toISOString(),
      status: "open", quotes: [],
    },
    {
      id: "nd3", mine: true, name: "Thandi Mahlangu", phone: "072 555 0134", kind: "cleaner", town: "Standerton", when: "week",
      details: "Move-out clean of a 2-bedroom flat before Friday.", at: new Date(Date.now() - 86_400_000).toISOString(),
      status: "open",
      quotes: [
        { id: "q1", tradeId: "t9", name: "Zodwa Shabangu", amount: 450, note: "I can come on Thursday morning with my own products. Pay me after.", at: new Date(Date.now() - 80_000_000).toISOString() },
        { id: "q2", tradeId: "t11", name: "Precious Nhlapo", amount: 380, note: "Free on Wednesday. Windows included.", at: new Date(Date.now() - 70_000_000).toISOString() },
      ],
    },
  ];
  const courses: Course[] = [
    {
      id: "c1", title: "Hospitality and food safety learnership", provider: "Lekwa Hospitality Academy (demo)", town: "Standerton",
      kind: "learnership", nqf: "NQF 2", months: 12, stipend: 3000, closing: day(18), accredited: true,
      about: "Kitchen, food safety and guest service, with practice at lodges and restaurants in Standerton.",
      reqs: "Grade 10 or higher. Age 18 to 35. Unemployed.",
    },
    {
      id: "c2", title: "Dairy and farm worker learnership", provider: "Lekwa Dairy (demo)", town: "Lekwa farms",
      kind: "learnership", nqf: "NQF 1", months: 12, stipend: 2800, closing: day(11), accredited: true,
      about: "Animal care, milking and farm safety. Transport from Sakhile on the staff bakkie.",
      reqs: "No matric needed. Age 18 to 35. Able to do physical work.",
    },
    {
      id: "c3", title: "Plumbing skills programme", provider: "Gert Sibande Skills Centre (demo)", town: "Sakhile",
      kind: "skills", nqf: "NQF 3", months: 6, stipend: 2000, closing: day(25), accredited: true,
      about: "Hands-on plumbing basics: pipes, fittings, geysers and safety. Leads to trade test preparation.",
      reqs: "Grade 9 or higher with Maths. Age 18 to 35.",
    },
    {
      id: "c4", title: "Computer basics and job readiness", provider: "Standerton Library (demo)", town: "Standerton",
      kind: "short", nqf: "", months: 1, stipend: 0, closing: day(9), accredited: false,
      about: "Email, Word, a CV and interview practice. Four Saturday mornings. Bring your ID.",
      reqs: "Anyone looking for work. No qualification needed.",
    },
    {
      id: "c5", title: "Learner's licence study group", provider: "Morgenzon Youth Desk (demo)", town: "Morgenzon",
      kind: "short", nqf: "", months: 1, stipend: 0, closing: day(6), accredited: false,
      about: "Study the K53 rules together and do practice tests before booking your learner's licence test.",
      reqs: "Age 17 or older.",
    },
  ];
  return {
    role: "seeker",
    me: {
      id: "me",
      name: "Thandi Mahlangu",
      phone: "072 555 0134",
      email: "thandi@example.com",
      town: "Standerton",
      qual: "Matric (Grade 12)",
      signedUp: true,
      consents: { terms: true, share: true, email: true, whatsapp: false },
    },
    cv: {
      template: "classic",
      objective: "Hard-working matriculant from Standerton looking for my first job in retail or admin, where I can learn and grow.",
      education: [{ id: "ed1", what: "Matric (Grade 12)", where: "Hoërskool Standerton", year: "2024" }],
      experience: [{
        id: "ex1",
        role: "Volunteer tutor",
        org: "Sakhile Library homework club",
        years: "2023 to 2024",
        did: "Helped Grade 8 and 9 learners with Maths homework twice a week.",
      }],
      skills: "Customer service, Basic computer skills (Word, email), Cash handling, isiZulu, English, Afrikaans",
      references: [{ id: "rf1", name: "Mrs N. Zwane", rel: "Librarian, Sakhile Library", phone: "017 *** ****" }],
    },
    employers,
    jobs,
    trades,
    myTrade: {
      name: "Sam Nkabinde",
      trade: "electrician",
      custom: "",
      town: "Standerton",
      phone: "082 000 0199",
      about: "House wiring, DB boards and prepaid meter faults in Standerton and Sakhile.",
      years: 6,
      plan: "none",
      photos: [],
      voice: "",
      voiceSecs: 0,
      waRequests: true,
      signedUp: false,
      phoneOk: false,
      phoneVia: "",
      email: "",
      idLast4: "",
      idInfo: null,
      idPhoto: "",
      badgeNotes: {},
      areas: ["Standerton", "Sakhile"],
      refs: [],
      selfie: "",
      policeDoc: "",
      papersDoc: "",
      badges: { basic: "none", id: "none", police: "none", papers: "none" },
      consents: { terms: false, idCheck: false, police: false },
    },
    needs,
    courses,
    interested: [],
    courseApps: [],
    adminName: "",
    flags: [{
      id: "f1", kind: "general", refId: "", label: "Phone call", reason: "deposit",
      details: "A man phoned saying he can get me a learnership at the mine if I pay R500 first.",
      at: now, status: "open",
    }],
    others: [
      {
        id: "s2", name: "Sipho Nkosi", town: "Sakhile", headline: "Farm worker, 3 years on a dairy", qual: "Grade 11", phone: "071 *** **12",
        skills: ["Milking", "Animal care", "Fencing"], exp: "General worker, Vaalbank Farm (2022 to now)",
      },
      {
        id: "s3", name: "Lerato Mokoena", town: "Standerton", headline: "Matriculant looking for a first job", qual: "Matric (Grade 12)", phone: "082 *** **47",
        skills: ["Customer service", "Cash handling", "isiZulu, Sesotho, English"], exp: "Volunteer, church soup kitchen",
      },
      {
        id: "s4", name: "Bongani Dlamini", town: "Thuthukani", headline: "Tractor and forklift operator", qual: "Grade 10", phone: "073 *** **90",
        skills: ["Code 8 licence", "Forklift", "Basic maintenance"], exp: "Driver, Thuthukani Co-op (2019 to 2024)",
      },
    ],
    myEmployer: "e1",
    prefs: { lang: "en", dataSaver: false, theme: "system" },
    docs: [],
    reports: [{
      id: "r1", jobId: "j7", reason: "money",
      details: "Someone phoned me and said I must pay R350 for a uniform before I start.",
      at: now, status: "open",
    }],
    apps: [
      app("a1", "j1", "s2", "shortlisted", "I have worked on a dairy for three years and can start immediately."),
      app("a2", "j5", "s4", "submitted", "I have a Code 8 licence and five years of tractor work."),
      app("a3", "j1", "s4", "viewed", ""),
      app("a4", "j2", "me", "viewed", "I am friendly, good with numbers and live close to the store."),
    ],
    saved: ["j2", "j3", "j5"],
    notes: [
      { id: uid("n"), to: "me", text: "Your application for Cashier was viewed by Standerton Spar (demo).", at: now, read: false },
      { id: uid("n"), to: "e1", text: "New applicant: Bongani Dlamini applied for Tractor Driver.", at: now, read: false },
      { id: uid("n"), to: "admin", text: "Open report: Shelf Packer. A seeker was asked to pay R350 for a uniform.", at: now, read: false },
    ],
    alerts: { towns: ["Standerton"], cats: ["Retail and Sales", "Admin and Office"] },
    filters: { q: "", town: "", type: "", cat: "", sort: "match", qualify: false, alertsOnly: false, pay: 0 },
    tab: { seeker: "jobs", employer: "dash", admin: "review", worker: "requests" },
  };
}
