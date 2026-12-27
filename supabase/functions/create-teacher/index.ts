// create-teacher — v3.10.0 (zero-import: raw fetch to Auth Admin + PostgREST)
// Creates a REAL login account (email or mobile + password) for a new teacher,
// server-side with the service-role key. Only Principal / HOD / Super Admin may
// call it (verified from the caller's JWT). Optionally assigns class/subject and
// class in-charge. Returns a generated temp password once when none was supplied.
// Zero imports on purpose: remote module imports (jsr/esm.sh) boot-failed on
// this project (503 BOOT_ERROR); raw fetch boots reliably.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const normMobile = (m: string) => {
  const d = (m || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) return "92" + d.slice(1);
  return d;
};
const genPw = () =>
  "Teach#" +
  Array.from(crypto.getRandomValues(new Uint8Array(6))).map((b) => String(b % 10)).join("") +
  "x";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const url = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
    const svcKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const callerAuth = req.headers.get("Authorization") || "";
    if (!url || !svcKey) return json({ error: "Server keys missing" }, 500);
    const svcH = { apikey: svcKey, Authorization: "Bearer " + svcKey, "Content-Type": "application/json" };

    // 1) Who is calling?
    const meRes = await fetch(url + "/auth/v1/user", { headers: { apikey: svcKey, Authorization: callerAuth } });
    if (!meRes.ok) return json({ error: "Not signed in" }, 401);
    const me = await meRes.json().catch(() => null);
    if (!me?.id) return json({ error: "Not signed in" }, 401);

    // 2) Caller profile + role gate
    const profRes = await fetch(
      url + "/rest/v1/profiles?select=*&id=eq." + encodeURIComponent(me.id) + "&limit=1",
      { headers: svcH }
    );
    const profs = await profRes.json().catch(() => []);
    const caller = Array.isArray(profs) ? profs[0] : null;
    if (!caller || !["principal", "super_admin", "hod"].includes(caller.role)) {
      return json({ error: "Only Principal / HOD / Super Admin can create teacher logins" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const fullName = String(body.full_name || "").trim();
    if (!fullName) return json({ error: "Full name is required" }, 400);
    const mobile = normMobile(String(body.mobile || ""));
    let email = String(body.email || "").trim().toLowerCase();
    if (!email && mobile) email = mobile + "@phone.classdesk.app";
    if (!email) return json({ error: "Email or mobile is required" }, 400);
    const orgId = body.organization_id || caller.organization_id || null;
    if (!orgId && caller.role === "super_admin") {
      return json({ error: "Super Admin must pick the organisation" }, 400);
    }
    const providedPw = String(body.password || "");
    const password = providedPw || genPw();

    // 3) Create the real auth account (service-role Admin API)
    const cuRes = await fetch(url + "/auth/v1/admin/users", {
      method: "POST",
      headers: svcH,
      body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: fullName } }),
    });
    const cuText = await cuRes.text();
    let cu: any = null;
    try { cu = JSON.parse(cuText); } catch {}
    if (!cuRes.ok || !cu?.id) {
      return json({ error: cu?.msg || cu?.message || ("Auth create failed (" + cuRes.status + ")") }, 400);
    }
    const uid = cu.id;

    // 4) Profile row (roll back the auth user if this fails)
    const pRes = await fetch(url + "/rest/v1/profiles", {
      method: "POST",
      headers: { ...svcH, Prefer: "return=minimal" },
      body: JSON.stringify({
        id: uid, email, full_name: fullName, role: "teacher", level: 50,
        organization_id: orgId, mobile: mobile || null, is_test: false, is_active: true,
      }),
    });
    if (!pRes.ok) {
      await fetch(url + "/auth/v1/admin/users/" + uid, { method: "DELETE", headers: svcH }).catch(() => {});
      return json({ error: "Profile create failed (" + pRes.status + ")" }, 400);
    }

    // 5) Assignments + optional in-charge
    const assigns = Array.isArray(body.assignments) ? body.assignments : [];
    for (const a of assigns) {
      if (!a?.class_id) continue;
      await fetch(url + "/rest/v1/teacher_assignments", {
        method: "POST",
        headers: { ...svcH, Prefer: "return=minimal" },
        body: JSON.stringify({ organization_id: orgId, owner_id: null, teacher_id: uid, class_id: a.class_id, subject_id: a.subject_id || null }),
      }).catch(() => {});
    }
    if (body.incharge_class_id) {
      await fetch(
        url + "/rest/v1/classes?id=eq." + encodeURIComponent(body.incharge_class_id) +
        "&organization_id=eq." + encodeURIComponent(orgId),
        { method: "PATCH", headers: { ...svcH, Prefer: "return=minimal" }, body: JSON.stringify({ incharge_id: uid }) }
      ).catch(() => {});
    }

    // 6) Audit (best effort)
    await fetch(url + "/rest/v1/audit_log", {
      method: "POST",
      headers: { ...svcH, Prefer: "return=minimal" },
      body: JSON.stringify({
        organization_id: orgId, actor_id: caller.id, actor_name: caller.full_name,
        actor_role: caller.role, actor_level: caller.level,
        action: "teacher_created", entity: "teacher",
        detail: fullName + " (" + email + ") login created by " + caller.full_name,
      }),
    }).catch(() => {});

    return json({ id: uid, email, temp_password: providedPw ? null : password });
  } catch (e) {
    return json({ error: String((e as { message?: string })?.message || e) }, 500);
  }
});
