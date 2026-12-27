export const ROLES: Record<string,{label:string;level:number}> = {
 super_admin:{label:"Super Admin (Abdullah)",level:100},
 sub_super_admin:{label:"Sub Super Admin DGM (view only)",level:90},
 principal:{label:"Principal",level:80},
 hod:{label:"HOD",level:70},
 hr:{label:"HR",level:60},
 accountant:{label:"Accountant",level:60},
 exam_controller:{label:"Exam Controller",level:60},
 reception:{label:"Reception / Admissions",level:60},
 class_incharge:{label:"Class In-charge",level:60},
 teacher:{label:"Teacher",level:50},
 library:{label:"Library",level:50},
 transport:{label:"Transport",level:50},
 solo_teacher:{label:"Solo Teacher",level:40},
};
export const DEPARTMENTS = ["Administration","Academics","Human Resources","Accounts","Examinations","Admissions","Class Teachers","Library","Transport","IT & Support"];
export const PERMISSIONS = ["attendance","tests_marks","fees","timetable","whatsapp","announcements","audit_below","imports_exports","principal_reports","payroll","library","transport","admissions","org_settings"];
export type Profile = { id:string; email:string; full_name:string; role:string; level:number; organization_id:string|null; can_see_audit_below:boolean; dgm_share_pct:number; is_test:boolean; campus_pref?:string };
