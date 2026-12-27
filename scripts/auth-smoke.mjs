// Auth smoke test — run locally (needs internet to Supabase):
//   NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... node scripts/auth-smoke.mjs
// Signs in with EVERY test account (password Test@1234) and prints a proof table.
// Exit code 1 if any login fails. NEVER commit real keys; TEST password only for @classdesk.test accounts.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !anon) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"); process.exit(2); }
const supabase = createClient(url, anon, { auth: { persistSession: false } });

const ACCOUNTS = [
  ["abdullah@classdesk.test", "super_admin (Abdullah)", "/ + /admin"],
  ["dgm@classdesk.test", "sub_super_admin (DGM)", "/dgm"],
  ["principal@classdesk.test", "principal (school)", "/ Today Board"],
  ["hr@classdesk.test", "hr (school)", "/ domain"],
  ["hod@classdesk.test", "hod (school)", "/ domain"],
  ["accountant@classdesk.test", "accountant (school)", "/ domain"],
  ["exam@classdesk.test", "exam_controller (school)", "/ domain"],
  ["reception@classdesk.test", "reception (school)", "/ domain"],
  ["teacher@classdesk.test", "teacher (school)", "/ own classes"],
  ["library@classdesk.test", "library (school)", "/ domain"],
  ["transport@classdesk.test", "transport (school)", "/ domain"],
  ["solo@classdesk.test", "solo_teacher", "/ own students"],
  ["teacher2@classdesk.test", "teacher (org 2, isolation)", "/ own classes"],
  ["principal.college@classdesk.test", "principal (college)", "/ Today Board"],
  ["hod.medical@classdesk.test", "hod (college)", "/ domain"],
  ["hod.ics@classdesk.test", "hod (college)", "/ domain"],
  ["hod.eng@classdesk.test", "hod (college)", "/ domain"],
  ["hr.college@classdesk.test", "hr (college)", "/ domain"],
  ["accountant.college@classdesk.test", "accountant (college)", "/ domain"],
  ["exam.college@classdesk.test", "exam_controller (college)", "/ domain"],
  ["reception.college@classdesk.test", "reception (college)", "/ domain"],
  ["library.college@classdesk.test", "library (college)", "/ domain"],
  ["transport.college@classdesk.test", "transport (college)", "/ domain"],
  ...["english", "english2", "english3", "english4", "urdu", "urdu2", "urdu3", "islamiyat", "islamiyat2", "islamiyat3", "pakstudies", "pakstudies2", "pakstudies3", "computer", "computer2", "computer3", "physics", "physics2", "physics3", "physics4", "maths", "maths2", "maths3", "maths4", "biology", "biology2", "biology3", "chemistry", "chemistry2", "chemistry3", "statistics", "statistics2", "statistics3"].map((s) => [`t.${s}@classdesk.test`, `teacher (${s}, college)`, "/ own classes"]),
];
let pass = 0, fail = 0;
console.log("email | role | landing | result");
for (const [email, role, landing] of ACCOUNTS) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: "Test@1234" });
  const ok = !!data?.user && !error;
  if (ok) pass++; else fail++;
  console.log(`${email} | ${role} | ${landing} | ${ok ? "PASS" : "FAIL: " + error?.message}`);
  await supabase.auth.signOut();
  await new Promise((r) => setTimeout(r, 350)); // avoid rate limit bursts
}
console.log(`\nTOTAL ${pass}/${ACCOUNTS.length} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
