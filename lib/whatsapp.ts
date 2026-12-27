export function waNumber(raw:string){ let d=(raw||"").replace(/\D/g,""); if(d.startsWith("00")) d=d.slice(2); if(d.startsWith("0")) d="92"+d.slice(1); if(d.length===10 && d.startsWith("3")) d="92"+d; return d; }
export function waLink(phone:string, text:string){ const n=waNumber(phone); return `https://wa.me/${n}?text=${encodeURIComponent(text)}`; }
export function fillTemplate(body:string, vars:Record<string,string>){ return Object.entries(vars).reduce((a,[k,v])=>a.split(`{${k}}`).join(v), body); }
export const SYSTEM_TEMPLATES=[
 {name:"Absent today",body:"Assalam-o-Alaikum, {parent}. {student} was absent today ({date}). Please send reason. Reply confirming. — {org}"},
 {name:"Leave confirm",body:"Assalam-o-Alaikum, {parent}. Leave of {student} for {date} is confirmed. Thank you. — {org}"},
 {name:"Marks alert",body:"Assalam-o-Alaikum, {parent}. {student} got {marks}/{max} in {test}. — {org}"},
 {name:"Result card",body:"Assalam-o-Alaikum, {parent}. Result of {student}: {result}. Full card link is in the parent link. — {org}"},
 {name:"Fee reminder",body:"Assalam-o-Alaikum, {parent}. Fee Rs {amount} for {student} ({month}) is due. Please deposit. — {org}"},
 {name:"Announcement",body:"Announcement from {org}: {announcement}"},
 {name:"Marketing / admission open",body:"Admissions open at {org}! Classes {classes}. Visit office or reply here. — {org}"},
];
