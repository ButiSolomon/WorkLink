import type { Application, Data, Employer, Job, JobStatus, JobType, Trade } from "./types";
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
  ];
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
  const trades: Trade[] = [
    { id: "t1", name: "Sipho Mahlangu", trade: "plumber", town: "Standerton", phone: "082 000 0142", about: "Leaks, blocked drains, geysers and toilet fittings. Same-day call-outs in Standerton.", years: 11, plan: "featured", verified: true },
    { id: "t2", name: "Thabo Nkosi", trade: "electrician", town: "Sakhile", phone: "071 000 0188", about: "House wiring, DB boards, prepaid meter faults and plug points.", years: 9, plan: "featured", verified: true },
    { id: "t3", name: "Lerato Dube", trade: "electrician", town: "Standerton", phone: "073 000 0160", about: "Lighting, stove points and small repairs. Weekends available.", years: 4, plan: "listed", verified: false },
    { id: "t4", name: "Jabu Mokoena", trade: "welder", town: "Morgenzon", phone: "082 000 0177", about: "Gates, burglar bars and farm repairs. I travel to Standerton.", years: 15, plan: "listed", verified: true },
    { id: "t5", name: "Nomsa Khumalo", trade: "painter", town: "Standerton", phone: "072 000 0133", about: "Interior and exterior painting for houses and small shops.", years: 6, plan: "listed", verified: true },
    { id: "t6", name: "Musa Zwane", trade: "builder", town: "Sakhile", phone: "071 000 0191", about: "Plastering, small rooms and crack repairs. I bring a helper.", years: 8, plan: "listed", verified: true },
    { id: "t7", name: "Bongani Dlamini", trade: "mechanic", town: "Thuthukani", phone: "073 000 0120", about: "Bakkie and car servicing, brakes and batteries.", years: 7, plan: "listed", verified: false },
    { id: "t8", name: "Piet van Zyl", trade: "plumber", town: "Thuthukani", phone: "082 000 0104", about: "Farm plumbing and borehole pumps.", years: 20, plan: "listed", verified: true },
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
      town: "Standerton",
      phone: "082 000 0199",
      about: "House wiring, DB boards and prepaid meter faults in Standerton and Sakhile.",
      years: 6,
      plan: "none",
    },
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
    tab: { seeker: "jobs", employer: "dash", admin: "review", worker: "listing" },
  };
}
