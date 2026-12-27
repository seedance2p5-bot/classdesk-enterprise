// Flexible gender/campus LOGIC (never hard structure).
// - campus: '' = single/main or merged campus; 'boys'/'girls' = separate campuses. Optional.
// - class gender_mode: 'mixed' (default, everyone), 'boys', 'girls'. Optional per class.
// - student gender: 'male' | 'female' | '' (not set). Unset fits any class (flagged in UI).
export type GenderMode = "mixed" | "boys" | "girls";
export function classMode(c: any): GenderMode {
  if (!c) return "mixed";
  if (c.gender_mode === "boys" || c.gender_mode === "girls" || c.gender_mode === "mixed") return c.gender_mode;
  if (c.campus === "boys") return "boys";
  if (c.campus === "girls") return "girls";
  return "mixed";
}
export const genderLabel = (g: string) => g === "male" ? "♂ Male" : g === "female" ? "♀ Female" : "— not set";
export const genderBadge = (g: string) => g === "male" ? "♂" : g === "female" ? "♀" : "?";
export const modeLabel = (m: GenderMode) => m === "boys" ? "Boys class" : m === "girls" ? "Girls class" : "Mixed class";
// Opposite-gender add is blocked; unset gender is allowed (shown with ? badge) so nothing is locked.
export function canAddGender(gender: string, c: any): { ok: boolean; msg: string } {
  const m = classMode(c);
  if (m === "boys" && gender === "female") return { ok: false, msg: "This is a Boys class — a female student cannot be added here. Choose a Mixed/Girls class, or change this class to Mixed in Settings." };
  if (m === "girls" && gender === "male") return { ok: false, msg: "This is a Girls class — a male student cannot be added here. Choose a Mixed/Boys class, or change this class to Mixed in Settings." };
  return { ok: true, msg: "" };
}
// Roster logic: boys class shows boys (+ not-set flagged), girls class shows girls, mixed shows all.
export function studentFitsClass(s: any, c: any): boolean {
  const m = classMode(c);
  if (m === "mixed") return true;
  if (m === "boys") return s.gender !== "female";
  return s.gender !== "male";
}
export function classSuffix(c: any): string {
  const parts: string[] = [];
  if (c?.campus) parts.push(c.campus === "boys" ? "Boys campus" : "Girls campus");
  parts.push(modeLabel(classMode(c)));
  if (c?.batch) parts.push(`${c.batch}${c.start_date ? ` (starts ${String(c.start_date).slice(0, 10)})` : ""}`);
  return ` · ${parts.join(" · ")}`;
}
// Campus view filter (merged/single friendly): campus='' belongs to every view.
export function fitsCampusView(sOrC: any, view: string): boolean {
  if (!view || view === "all") return true;
  return !sOrC?.campus || sOrC.campus === view;
}
