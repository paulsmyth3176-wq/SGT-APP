/* =====================================================================
   WWASD? — CARD CONTENT
   Edit text here. The app and the printable 3x5 cards both read this file.
   Block types: text, list, check, warn, note, table, kv, big, tool
   policy: keys into POLICY (policytext.js)   forms: keys into FORMS
   ===================================================================== */

const APP = {
  name: "WWASD?",
  long: "What Would Al Stogden Do?",
  rules: [
    "Steal something and call it “acquired.”",
    "Do everything, even if it’s not your direct responsibility.",
    "Say “don’t ask questions.”"
  ],
  version: "0.4.2 proof of concept",
  checked: "11/25/2026",
  eformsLibrary: "http://lasdweb/sites/eForms/Documents/Forms/AllItems.aspx"
};

const PARS = {
  cdm: "https://pars.lasd.org/Viewer/Manuals/14249",
  lof: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13602",
  planned: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13603",
  wrap: "https://pars.lasd.org/Viewer/Manuals/14249/Content/21787",
  chair: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13619",
  medRestraint: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13618",
  pregnant: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13609",
  review: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13627",
  cfrt: "https://pars.lasd.org/Viewer/Manuals/14249/Content/13628",
  cats: "https://pars.lasd.org/Viewer/Manuals/10008/Content/21034"
};

/* Forms. eforms: direct eForms link when known (else the library page is used).
   copy: path to a stored blank PDF in /forms when added, e.g. "forms/SH-J-480.pdf". */
const FORMS = {
  "SH-J-456": { name: "W/C Inmate Extraction Checklist", rev: "12/2021", eforms: null, copy: null },
  "SH-R-637": { name: "Inmate Safety Chair Security Check Log", rev: "06/2024", eforms: null, copy: null },
  "SH-J-480": { name: "WRAP Restraint/WRAP Cart Security Check Log", rev: "02/26", eforms: null, copy: null },
  "SH-J-212F": { name: "Use of Force – Medical Report", rev: "12/2025", eforms: null, copy: null },
  "SH-J-431": { name: "Watch Commander\u2019s In-Custody Death Reporting Form", rev: "02/2025 (draft)", eforms: null, copy: null },
  "SH-J-430": { name: "CSS In-Custody Death Reporting Form \u2013 Inmate Info Sheet", rev: "", eforms: null, copy: null },
  "IAB-MNF": { name: "IAB Mandatory Notification Form", rev: "1/16/2024", eforms: null, copy: null },
  "SH-R-438": { name: "Supervisor’s Report on Use of Force", rev: "", eforms: null, copy: null },
  "SH-R-438-C1": { name: "Supervisor’s Report on Use of Force – Category 1 Short Form", rev: "", eforms: null, copy: null }
};

/* Contacts. Numbers from the SH-J-431 (rev. 05/2022) unless noted.
   hours: when the main number applies. days 1=Mon..7=Sun; times are 24h "HHMM". Outside hours, "after" is used.
   CFIT names/numbers come from cfit-roster.js (or a schedule loaded on the device). */
const CONTACTS = [
  { id: "cfit", unit: "CFIT on-call sergeant", phone: "", note: "All Category 2 and 3 force. Today\u2019s sergeant comes from the on-call roster.", src: "CFIT rollout schedule" },
  { id: "cfrt", unit: "CFRT", phone: "(323) 526-5510", hours: { days: [1, 2, 3, 4], start: "0600", end: "1600", label: "Business hours, Mon\u2013Thu" },
    after: { unit: "CFRT on-call Lieutenant via Department Operations Center", phone: "(213) 229-2222", label: "After hours" }, note: "W/C notifies by phone. CFRT Lt decides whether to respond.", src: "CDM 7-07/010.00; team direction" },
  { id: "iab", unit: "IAB on-call Lieutenant", phone: "(323) 890-5300", alt: { unit: "After hours: via Sheriff\u2019s Information Bureau", phone: "(213) 229-2222" }, email: "IAB Mandatory Notification", note: "Deaths following contact with a member, and the force incidents listed in MPP 3-10/100.00.", src: "SH-J-431; MPP 5-03/180.05" },
  { id: "homicide", unit: "Homicide Bureau", phone: "(323) 890-5500", src: "SH-J-431" },
  { id: "sib", unit: "Sheriff\u2019s Information Bureau (SIB) / Department Operations Center", phone: "(213) 229-2222", src: "SH-J-431" },
  { id: "ccsb", unit: "Custody Compliance and Sustainability Bureau (CCSB)", phone: "(213) 893-6755", hours: { days: [1, 2, 3, 4, 5], start: "0600", end: "1600", label: "Office (0600\u20131600 weekdays)" },
    after: { unit: "CCSB after hours", phone: "(213) 703-0005", label: "After hours (1600\u20130600, weekends, holidays)" }, email: "CCSB \u2013 Death Review Team (ccsbdeathrevteam@lasd.org)", src: "SH-J-431; Bulletin 2021-11" },
  { id: "irc", unit: "IRC Watch Deputy", phone: "(213) 680-6958", src: "SH-J-431" },
  { id: "medcmd", unit: "Sheriff\u2019s Medical Command Center", phone: "(213) 757-5000", alt: { unit: "Also", phone: "(213) 757-5100" }, note: "Also (213) 757-5200.", src: "SH-J-431 (draft Rev. 02/2025)" },
  { id: "cis", unit: "Custody Investigative Services (CIS): suspected overdoses", phone: "(213) 407-6522", src: "SH-J-431 (draft Rev. 02/2025)" },
  { id: "cisk9", unit: "CIS K-9 Sergeant: suspected overdoses", phone: "(213) 326-2881", src: "SH-J-431 (draft Rev. 02/2025)" },
  { id: "ops", unit: "Operations Center", phone: "(213) 229-3392", src: "SH-J-431 (draft Rev. 02/2025)" },
  { id: "rmb", unit: "Risk Management Bureau \u2013 Civil Litigation Unit", phone: "(323) 890-5400", src: "SH-J-431" },
  { id: "chs", unit: "Correctional Health Services (pending diagnosis follow-up)", phone: "(213) 893-5544", src: "SH-J-212F (rev. 12/2025)" },
  { id: "jiu", unit: "JIU on-call (through SIB; ask for the JIU on-call)", phone: "(213) 229-2222", note: "Do not call JIU personnel directly. SIB has the on-call roster. Give the incident location and a callback number.", src: "CIS JIU on-call assignments (Nov 2026 \u2013 Jan 2027)" }
];

const CATEGORIES = [
  { id: "force", name: "Force Policy", icon: "⚖️" },
  { id: "restraints", name: "Restraints", icon: '<img class="icimg" src="icons/handcuffs.svg" alt="">' },
  { id: "weapons", name: "Special Weapons & Less Lethal", icon: "🎯" },
  { id: "investigation", name: "Investigation", icon: "🔍" },
  { id: "reports", name: "Reports & Packages", icon: "📁" },
  { id: "death", name: "Inmate Death", icon: "🕯️" },
  { id: "reference", name: "Reference", icon: "📘" }
];

const CARDS = [

/* ---------------------------------------------------------------- FORCE */
{
  id: "limitations", cat: "force", pocket: true,
  title: "Limitations on Force",
  sub: "Head strikes, kicks, restrained inmates, deadly force",
  sources: [{ label: "CDM 7-01/030.00 (rev. 8/4/2024)", url: PARS.lof }],
  policy: ["lof-intro"],
  tags: "head strike punch kick restrained taser oc chemical spit spitting bite biting fighting stance deadly 835a pregnant",
  blocks: [
    { type: "warn", text: "No strikes, punches, kicks, or force on a restrained inmate in response to <b>passive resistance, active resistance, or mere verbal threats</b>. Never as punishment or retaliation. Reduce force as resistance decreases; stop when the threat ends." },
    { type: "tool", tool: "limits" },
    { type: "list", title: "Definitions", items: [
      "<b>Passive resistance:</b> uncooperative, may argue, not a threat (standing still, sitting, lying down, going limp, grabbing a fixed object).",
      "<b>Active resistance:</b> not complying and actively preventing control, but not an assault (pulling away, pinning arms, thrashing, going rigid).",
      "<b>Imminent:</b> ready to take place, impending, likely to happen.",
      "<b>Serious injury:</b> loss of consciousness, concussion, bone fracture, protracted loss/impairment of a body part or organ, extensive suturing, serious disfigurement."
    ]},
    { type: "list", title: "Other effective techniques (articulate why these would not work)", items: [
      "Strikes/punches to the body, takedowns",
      "Command presence, advisements, warnings, verbal persuasion, commands",
      "Delaying tactics, tactical repositioning, physical barriers, distance",
      "OC spray or Taser (not on restrained inmates unless the three criteria are met)",
      "Waiting for additional staff and resources"
    ]},
    { type: "note", text: "Members shall explain why they used personal weapons and why a lower level of force was unavailable or would have been ineffective." }
  ],
  print: {
    front: `<h3>LIMITATIONS ON FORCE <small>CDM 7-01/030.00</small></h3>
<p class="pw">Not for passive/active resistance or mere verbal threats. Never punishment or retaliation.</p>
<p><b>Strikes/punches to face, head, or neck</b> &mdash; prohibited unless <u>ALL</u>:</p>
<ol><li>Inmate is physically assaultive, <b>and</b></li><li>Imminent danger of serious injury and/or death, <b>and</b></li><li>Other techniques would be ineffective.</li></ol>
<p><b>Spitting:</b> head strike only if spitting in process, other techniques ineffective, and imminent danger of serious injury. Stop once spitting ends.<br>
<b>Biting:</b> no head strike if biting stopped, no opportunity to bite, or no imminent danger of serious injury.<br>
<b>Fighting stance alone:</b> never a head strike.</p>
<p><b>Kicks:</b> on the ground or above the knee (standing) &mdash; same 3 criteria. Below the knee &mdash; assaultive inmate, to create distance and prevent injury.</p>`,
    back: `<h3>RESTRAINED INMATES &amp; DEADLY FORCE</h3>
<p><b>Restrained inmate:</b> strikes (anywhere), Taser, chemical agents prohibited unless (1) physically assaultive <u>or self-injurious</u>, (2) imminent danger of serious injury/death, (3) other techniques ineffective.</p>
<p><b>Restrained to a fixed object + assaultive:</b> personnel create distance and request a supervisor unless immediate intervention is required.</p>
<p><b>Deadly force only</b> (PC 835a(c)(1)):</p>
<ul><li>Impact weapon strikes to head/neck</li><li>Causing head to hit a hard fixed object</li><li>Kicking head (standing) of a person on the ground</li><li>Kneeing head causing it to strike a hard object</li><li>Special weapons, Taser, chemical agents on a known pregnant inmate</li></ul>
<p><small>Explain why personal weapons were used and why lower force was unavailable or ineffective.</small></p>`
  }
},
{
  id: "prevention", cat: "force",
  title: "Force Prevention Principles",
  sub: "Last resort, de-escalation, escorts, duty to intervene",
  sources: [{ label: "CDM 7-01/010.00 (rev. 1/4/2017, reviewed 9/24/2024)", url: PARS.cdm }],
  policy: ["prevention"],
  tags: "de-escalation escort duty to intervene excessive force supervisor last resort time distance",
  blocks: [
    { type: "list", items: [
      "Force is a <b>last resort</b>, at the level objectively reasonable to keep the jail safe.",
      "De-escalate first when possible: sound verbal communication, time, and distance.",
      "When force may be required, staff must <b>call a supervisor to the scene</b> as soon as time and circumstances permit.",
      "Use restraint techniques when possible and only the force the situation requires. End force as soon as possible; de-escalate as resistance decreases.",
      "<b>Escorts:</b> except in the most compelling circumstances, no one involved in the force or the recalcitrant-inmate interaction (participants, witnesses, directing supervisors) escorts the inmate to the clinic, housing, or a holding cell, unless no one else is reasonably available.",
      "<b>Duty to intervene:</b> members who witness force they know is excessive shall try, when feasible and safe, to de-escalate, reduce, control, or stop it.",
      "<b>Duty to protect:</b> intervene in inmate-on-inmate violence when reasonably safe."
    ]}
  ]
},
{
  id: "planned", cat: "force",
  title: "Planned vs. Reactive Force",
  sub: "The two types of force in custody",
  sources: [{ label: "CDM 7-01/040.00", url: PARS.planned }, { label: "Rosas 20.1–20.3" }],
  policy: ["rosas-planned", "pars-planned"],
  tags: "planned reactive tactical plan shift supervisor approve direct chemical agents delay entry",
  blocks: [
    { type: "kv", items: [
      ["Reactive force", "Used in response to an <b>immediate threat</b> to the safety of a Department member or another person, or when there is <b>no time to plan or wait for assistance</b>."],
      ["Planned force", "<b>All other force.</b>"]
    ]},
    { type: "list", title: "Planned force requirements (time and circumstances permitting)", items: [
      "Tactical plan approved by a shift supervisor, built on preventing force whenever possible",
      "Sergeant present to approve and direct the force",
      "Medical staff on scene, or on standby if impractical or unsafe",
      "Event video recorded",
      "Mental health on scene for cell extractions / similar planned force",
      "Chemical agents: delay entry long enough for the agent to work, but no longer than needed"
    ]},
    { type: "warn", text: "Do not intentionally expose an inmate known to be pregnant to chemical agents." }
  ]
},
{
  id: "extraction", cat: "force",
  title: "Cell Extraction",
  sub: "W/C Inmate Extraction Checklist essentials",
  sources: [{ label: "SH-J-456 (rev. 12/2021)" }, { label: "Rosas 2.11–2.13, 4.1, 4.3–4.5" }, { label: "CDM 7-01/040.00", url: PARS.planned }],
  policy: ["rosas-extraction", "pars-planned"],
  forms: ["SH-J-456"],
  tags: "extraction cell extraction ERT cooling off mental health court order judge chemical agents burst psychotic prescriber",
  blocks: [
    { type: "list", title: "Before force", items: [
      "Immediate or controlled extraction identified; reason documented (healthcare, gassing, disturbance, weapon/contraband, court order)",
      "Court removal: extraction order attached; judge advised that force may be used",
      "Medical records checked for conditions that make OC/Taser contraindicated",
      "Mental health staff on scene to try to resolve without force",
      "Mentally ill inmate, no obvious danger: reasonable “cooling off” period, then MH, a supervisor, or the W/C tries again",
      "Medical/MH order: prescribing provider notified and given a chance to de-escalate (or another provider if unavailable)",
      "Pregnancy checked: no special weapons, Taser, or chemical agents absent deadly force; no chemical exposure, safety chair, or WRAP",
      "Personnel qualified on assigned weapons, verified",
      "Video deputy and scribe assigned; briefing and rehearsal recorded",
      "Main Control notified; lockdown decision; air handler closed; adjacent areas evacuated"
    ]},
    { type: "warn", text: "<b>Chemical agents:</b> no repeated bursts until the agent has had time to work. If the inmate is acutely psychotic or so mentally disabled they cannot conform to commands, discontinue chemical agents after an initial burst fails." },
    { type: "list", title: "After", items: [
      "CCTV and all video preserved; Taser download",
      "Use of Force – Medical Report (SH-J-212F); injury photos",
      "Video interview(s) of involved inmate(s)",
      "Employee injury reports if needed",
      "Munitions accounted for; weapons returned to armory; evidence booked",
      "Inmate discipline report; Chief’s memo as required",
      "Debrief, critique, and plan for improvement"
    ]}
  ]
},
{
  id: "pregnant", cat: "force",
  title: "Pregnant Inmates",
  sub: "Force and restraint limits",
  sources: [{ label: "CDM 7-02/010.00", url: PARS.pregnant }, { label: "PC 4023.8(h)" }, { label: "SH-J-456, SH-R-637" }],
  policy: ["form-456-pregnant", "pars-pregnant"],
  tags: "pregnant pregnancy safety chair wrap chemical agents taser special weapons waist chain handcuff",
  blocks: [
    { type: "warn", text: "Absent circumstances that justify deadly force, <b>special weapons, Tasers, and chemical agents shall not be used</b> on an inmate known to be pregnant." },
    { type: "list", items: [
      "Do not intentionally expose a known pregnant inmate to chemical agents.",
      "Never place a pregnant inmate in the <b>safety chair</b> or the <b>WRAP</b>.",
      "WRAP CART transport: a pregnant inmate may not be handcuffed to the rear.",
      "No waist chain around the waist; handcuff individually, hands in front, never to other inmates.",
      "Labor, delivery, and recovery have additional restraint limits and W/C notification requirements (see CDM 7-02/010.00)."
    ]}
  ]
},
{
  id: "forcecats", cat: "force",
  title: "Reportable Force Categories",
  sub: "The five categories in MPP 3-10/038.00",
  sources: [{ label: "MPP 3-10/038.00", url: PARS.cats }],
  policy: ["pars-cats"],
  tags: "category categories pfp pointed firearm non-categorized category 1 2 3",
  blocks: [
    { type: "table", head: ["Category", "Includes"], rows: [
      ["Pointed Firearm at Person (PFP)", "Intentionally pointing a pistol, rifle, or shotgun at a person. Low-ready, holstered, or slung does not count; less-lethal devices are not PFP."],
      ["Non-Categorized", "Resisted hobble, searching/handcuffing, firm grip or control holds, with <b>no injury or complaint of pain</b> and no allegation of unreasonable force."],
      ["Category 1", "Takedowns; OC/aerosols or PepperBall powder causing only discomfort; pointing a firearm when alleged to violate policy. <b>No injury.</b>"],
      ["Category 2", "<b>Face, head, or neck strikes or punches with hands or fists</b>; any identifiable injury; pain later attributed to an identifiable injury; other force not Cat 1 or 3."],
      ["Category 3", "Shootings at/hitting a person; hospital admission, serious bodily injury, or death; impact/object strikes to face, head, neck; kicks or knee strikes to those areas; skeletal fractures; improvised weapons meeting Cat 3; canine bites; any IAB Force/Shooting Response Team response."]
    ]},
    { type: "warn", text: "<b>CFIT is notified on every Category 2 and every Category 3 use of force.</b> Today’s on-call sergeant is in the <a href=\"#/card/notify\">Notification Checker</a> and Contacts." }
  ]
},

/* ----------------------------------------------------------- RESTRAINTS */
{
  id: "wrap", cat: "restraints", pocket: true,
  title: "WRAP Restraint",
  sub: "Criteria, timer, care, and documentation",
  sources: [{ label: "CDM 7-03/050.00", url: PARS.wrap }, { label: "SH-J-480 (rev. 02/26)" }],
  policy: ["form-480", "pars-wrap"],
  forms: ["SH-J-480"],
  tags: "wrap wrap cart restraint immediate threat timer security check log sh-j-480 e-force tracking authorization",
  blocks: [
    { type: "list", title: "Immediate threat (either one)", items: [
      "Inmate is <b>violent or physically resisting</b>; or",
      "Inmate has shown, by words or actions, an <b>intent to be violent or resist</b> and, by the totality of circumstances, reasonably appears <b>presently capable</b> of causing physical harm to self, staff, or others if not WRAPped."
    ]},
    { type: "warn", text: "Never as punishment or harassment. Not on a <b>known pregnant</b> inmate, or when a <b>neck or back injury</b> is reasonably suspected. Consider less restrictive options first (WRAP CART alone, hobble)." },
    { type: "tool", tool: "timer", preset: "wrap" },
    { type: "list", title: "Extensions", items: [
      "<b>None.</b> The inmate shall not be retained in the WRAP longer than 2 hours.",
      "Attempt removal before 1 hour. If the inmate can’t be safely removed by then, document why.",
      "Within the 2 hours, a sergeant re-evaluates and authorizes continued retention every 30 minutes (violent, physically resistive, or threat of physical harm), with an explanation.",
      "WRAP CART alone (inmate affixed): 1-hour maximum; beyond that, full WRAP procedures apply."
    ]},
    { type: "list", title: "Care", items: [
      "In-person, direct visual observation until removed.",
      "Healthcare assessment at the clinic as soon as practicable, within 1 hour. Medical opinion on continued restraint controls.",
      "Place on side when safe; no pressure to the head or neck or unreasonable pressure on the back/shoulders; straps must not restrict breathing; check circulation.",
      "Offer fluids, restroom, prescribed medication, and exercise of extremities; document times or refusals. Provide any missed meal on removal.",
      "Medical distress (breathing problems, chest pain, color change, loss of consciousness): summon medical immediately; remove if an emergency appears to exist.",
      "Mental health need: request mental health services."
    ]},
    { type: "list", title: "Documentation", items: [
      "SH-J-480 started at placement",
      "Force used? Note before, during, or after placement (force package if yes)",
      "Supervising sergeant enters the log into the Use of Force Tracking System before end of shift",
      "Original to Facility Operations; copy scanned"
    ]}
  ],
  print: {
    front: `<h3>WRAP RESTRAINT <small>CDM 7-03/050.00</small></h3>
<p><b>Immediate threat</b> (either):</p>
<ol><li>Inmate is violent or physically resisting; <b>or</b></li><li>Inmate showed by words or actions an intent to be violent or resist and reasonably appears presently capable of causing physical harm to self or others if not WRAPped.</li></ol>
<p class="pw">Not on a known pregnant inmate or with a suspected neck/back injury. Never punishment.</p>
<p><b>Absent emergency:</b></p>
<ul class="cb"><li>On-duty W/C verbally authorizes</li><li>Placement video recorded</li><li>Sergeant (or above) present at placement <b>and removal</b></li></ul>
<p>In-person, direct visual observation until removed.</p>`,
    back: `<h3>WRAP CLOCK <small>SH-J-480</small></h3>
<table class="clock"><tr><td><b>Every 15 min</b></td><td>Deputy/CA safety check</td></tr>
<tr><td><b>Every 30 min</b></td><td>Sergeant authorizes 30 more minutes (explanation required)</td></tr>
<tr><td><b>Within 1 hr</b></td><td>Healthcare assessment (medical opinion controls)</td></tr>
<tr><td><b>Before 1 hr</b></td><td>Attempt removal; document why if not</td></tr>
<tr><td><b>2 hr max</b></td><td>Must be removed. <b>No extension.</b></td></tr></table>
<p>Offer fluids, restroom, meds, exercise of extremities (document if refused). Missed meal on removal.</p>
<p>Force used? Note before/during/after. Sergeant enters log into Use of Force Tracking System before end of shift.</p>`
  }
},
{
  id: "chair", cat: "restraints", pocket: true,
  title: "Safety Chair",
  sub: "Criteria, timer, extensions, and care",
  sources: [{ label: "CDM 7-03/040.00", url: PARS.chair }, { label: "SH-R-637 (rev. 06/2024)" }],
  policy: ["form-637", "pars-chair"],
  forms: ["SH-R-637", "SH-J-212F"],
  tags: "safety chair restraint chair timer extension two hour sh-r-637 vitals",
  blocks: [
    { type: "text", text: "Short-term security, temporary control, or safe transportation of an inmate identified as <b>violent, self-destructive, or a high security risk</b>, after less restrictive alternatives failed or appear ineffective." },
    { type: "warn", text: "Never as punishment or harassment. <b>Never on a pregnant inmate.</b> Resistance during placement = reportable force (438). Injury or pain complaint = SH-J-212 / SH-J-212F." },
    { type: "tool", tool: "timer", preset: "chair" },
    { type: "list", title: "Extensions", items: [
      "2-hour maximum unless exigent circumstances require continued retention.",
      "Each extension (past 2 hours, and each later 2-hour period): approved by a lieutenant or above, or the on-duty W/C, <b>in consultation with medical staff</b>. Reason on the SH-R-637 continuation page.",
      "After a full 2-hour period, remove for at least 30 minutes before reapplying, unless exigent.",
      "Over 8 hours: W/C consults healthcare staff on whether the inmate can be safely removed."
    ]},
    { type: "list", title: "Care", items: [
      "Continual, direct visual contact by designated personnel.",
      "Medical exam immediately if force was used, the inmate struggled, or complained of pain; healthcare assessment within 1 hour; vitals every hour. Medical opinion controls.",
      "Checks at least every 15 minutes: health, physical condition, straps secure, no circulation restriction.",
      "Food, water, prescribed medication, and restroom are not denied unless there is substantial cause, the W/C is notified, and available medical staff concur. Offer exercise of extremities.",
      "Calm for 30 minutes: summon a sergeant or above to decide on removal.",
      "Medical distress or difficulty breathing: summon medical immediately.",
      "Pain complaint or visible injury: evaluate immediately on release."
    ]},
    { type: "note", text: "<b>Check before relying on this:</b> SH-R-637 says healthcare assessment within 1 hour of placement. The policy page says immediately after placement if force was used, the inmate struggled, or complained of pain. The timer uses the stricter of the two." }
  ],
  print: {
    front: `<h3>SAFETY CHAIR <small>CDM 7-03/040.00</small></h3>
<p>Only for an inmate who is <b>violent, self-destructive, or a high security risk</b>, after less restrictive options failed.</p>
<p class="pw">Never punishment. <b>Never a pregnant inmate.</b></p>
<p><b>Absent exigency:</b></p>
<ul class="cb"><li>On-duty W/C authorizes; W/C Log entry</li><li>Sergeant (permanent rank) present at placement</li><li>Video recorded</li><li>Property removed except jail clothing</li></ul>
<p>Resistance = force (438). Injury/pain = SH-J-212 or SH-J-212F.</p>
<p>Continual, direct visual contact.</p>`,
    back: `<h3>CHAIR CLOCK <small>SH-R-637</small></h3>
<table class="clock"><tr><td><b>Every 15 min</b></td><td>Check health, condition, straps, circulation</td></tr>
<tr><td><b>Immediately</b></td><td>Medical exam if force, struggle, or pain complaint</td></tr>
<tr><td><b>Within 1 hr</b></td><td>Healthcare assessment; vitals every hour after</td></tr>
<tr><td><b>Calm 30 min</b></td><td>Sergeant decides on removal</td></tr>
<tr><td><b>2 hr max</b></td><td>Extension: Lt+ or W/C, with medical</td></tr></table>
<p>After a full 2 hrs: out 30 min before reapplying (unless exigent). Over 8 hrs: W/C consults healthcare.</p>
<p>Don’t deny food, water, meds, restroom without cause + W/C notified + medical concurs.</p>`
  }
},
{
  id: "restraintrules", cat: "restraints",
  title: "Restraint Principles & TARP",
  sub: "General rules, positional asphyxia, multi-point, TARP documentation",
  sources: [{ label: "Rosas 17.1–17.10" }, { label: "CDM 7-03/030.00", url: PARS.medRestraint }, { label: "CDM 7-07/000.00", url: PARS.review }],
  policy: ["rosas-restraints", "review-tarp", "pars-medrestraint"],
  tags: "restraint tarp hobble multi-point positional asphyxia breathing fixed object medically ordered",
  blocks: [
    { type: "list", title: "General principles", items: [
      "Restraints are security or medically ordered, never punishment.",
      "Only for a potential threat of harm, property destruction, or escape, or to escort/transport.",
      "Guard against medical distress. <b>The longer the restraint, the greater the risk.</b>",
      "Never on the head, nose, or neck, or in any way that restricts breathing or blood flow.",
      "Fixed objects only if designed for it, for the shortest time possible.",
      "Frequent, careful, documented monitoring of anyone restrained (other than escort/transport).",
      "Summon medical immediately for apparent distress or difficulty breathing."
    ]},
    { type: "warn", text: "<b>Positional asphyxia:</b> avoid putting weight on the back or shoulders in a way that impairs breathing. Once controlled, place the inmate on their side. Carried or on a gurney: on their side if practical." },
    { type: "list", title: "Multi-point restraints", items: [
      "Ordered by medical or mental health for an immediate threat of serious harm (shift supervisor only if no provider is available and there is no alternative such as the safety chair).",
      "Continuous observation if supine for an extended time.",
      "Provider reassesses at least every hour. Medication is never used solely for security."
    ]},
    { type: "list", title: "TARP: document in the 438 Incident Details", items: [
      "How long the inmate was TARPed",
      "EMS agency that responded",
      "How transported and body position(s) during transport",
      "Length of the transport phase",
      "Psychological/physical condition observed while TARPed and during transport",
      "Any alleged recent drug use, or cardiac/respiratory disease (asthma, bronchitis, emphysema)"
    ]}
  ]
},

/* ------------------------------------------------------------- WEAPONS */
{
  id: "lesslethal", cat: "weapons", pocket: true,
  title: "Less Lethal Distance Chart",
  sub: "Ranges, targets, and an in-range check",
  sources: [{ label: "Less Lethal Weapons Distance Chart (team card)" }],
  policy: ["chart-ll"],
  tags: "40mm exact impact sage pepperball fn 303 stinger stingball blastball taser x26p taser 10 mk-46 mk-9 mk-3 oc fogger distance range feet",
  blocks: [
    { type: "warn", text: "All projectiles: <b>avoid head, neck, and spine.</b>" },
    { type: "tool", tool: "lesslethal" },
    { type: "note", text: "<b>Verify:</b> the chart lists the Mk-9 both as “not a special weapon” and as “technically a special weapon – W/C authorized.” Confirm before relying on either." }
  ],
  print: {
    front: `<h3>LESS LETHAL DISTANCES <small>Avoid head, neck, spine</small></h3>
<table class="ll"><tr><th>Weapon</th><th>Min</th><th>Max</th><th>Target</th></tr>
<tr><td>40mm eXact iMpact</td><td>5'</td><td>120'</td><td>Low center mass, direct fire</td></tr>
<tr><td>40mm Extended Range</td><td>33'</td><td>230'</td><td>Low center mass, direct fire</td></tr>
<tr><td>40mm Direct Impact OC</td><td>5'</td><td>120'</td><td>Low center mass, direct fire</td></tr>
<tr><td>40mm SAGE Crush Nose OC</td><td>5'</td><td>120'</td><td>Low center mass, direct fire</td></tr>
<tr><td>PepperBall (person)</td><td>3'</td><td>60'</td><td>Low center mass, extremities</td></tr>
<tr><td>PepperBall (area)</td><td>&mdash;</td><td>150'</td><td>Wall/floor/ceiling saturation</td></tr>
<tr><td>FN 303</td><td>3'</td><td>164'</td><td>3&ndash;12': thighs; 12&ndash;164': low CM, extremities</td></tr></table>
<p><small>If preferred target is obstructed: back, arms, legs.</small></p>`,
    back: `<h3>TASER, OC, GRENADES</h3>
<table class="ll"><tr><th>Weapon</th><th>Min</th><th>Max</th><th>Target / notes</th></tr>
<tr><td>Taser X26P*</td><td>4"</td><td>25' (7&ndash;12 ideal)</td><td>Front lower torso / back below neck; split the beltline</td></tr>
<tr><td>Taser 10*</td><td>&mdash;</td><td>40'</td><td>Same</td></tr>
<tr><td>MK-46 (special)</td><td>12'</td><td>25&ndash;30'</td><td>Upper torso/face, 3-sec bursts, 6 sec total</td></tr>
<tr><td>MK-9 (W/C auth.)</td><td>6'</td><td>18&ndash;21'</td><td>Same</td></tr>
<tr><td>MK-3*</td><td>3'</td><td>10&ndash;12'</td><td>Same</td></tr>
<tr><td>Stinger grenade</td><td colspan="2">&mdash;</td><td>Riot/crowd control, 50' blast radius</td></tr>
<tr><td>Blastball (inert/OC)</td><td colspan="2">&mdash;</td><td>Diversionary, no pellets</td></tr>
<tr><td>CS Blastball</td><td colspan="2">&mdash;</td><td>Diversionary, CS. W/C authorized</td></tr></table>
<p><small>* Not a special weapon.</small></p>`
  }
},

/* -------------------------------------------------------- INVESTIGATION */
{
  id: "onscene", cat: "investigation", pocket: true,
  title: "Sergeant on Scene",
  sub: "First steps for an uninvolved sergeant",
  sources: [{ label: "CDM 7-07/000.00 (printed 1/20/2026)", url: PARS.review }, { label: "UOF Investigation Checklist (rev. 4/2017)" }],
  policy: ["review-sgt"],
  tags: "sergeant scene respond witnesses separate video photos medical first reports escort involved",
  blocks: [
    { type: "warn", text: "A sergeant who <b>planned, directed, or participated</b> in the force should not investigate it." },
    { type: "check", title: "On scene", items: [
      "Respond without delay; advise the W/C or supervising Lt.",
      "Welfare of staff and inmate; documented medical assessment ASAP (refusals only to medical staff)",
      "Involved staff do not escort or transport the inmate",
      "Separate involved and witness staff until first reports are written",
      "Identify all witnesses: staff, medical/MH, chaplains, civilians, inmates (including those who say they saw nothing)",
      "Interview inmate witnesses away from other inmates and involved staff",
      "Photograph/video the scene as close to incident conditions as possible",
      "Find and secure all recordings (CCTV, handheld, BWC)",
      "Conduct a debrief with involved staff",
      "Photograph staff injuries, swelling, redness, or document none",
      "Notifications: see the Notification Checker"
    ]},
    { type: "check", title: "Reports and video", items: [
      "Everyone who used, directed, or witnessed force writes a first report before going off duty",
      "If any potential policy violations are observed, consult the W/C before going further",
      "If viewing CCTV video would be beneficial after the first reports have been reviewed, provide personnel with the video admonishment and then allow video review; changes go in a supplemental or are specifically noted",
      "Hospital: interview the physician on extent of injuries and consistency with reported force; follow up on admission or a pending diagnosis"
    ]},
    { type: "warn", text: "<b>IAB Force/Shooting Team responding?</b> Your role is limited to: notify the W/C, identify witnesses, keep involved members from communicating, preserve the scene and evidence." }
  ],
  print: {
    front: `<h3>SERGEANT ON SCENE <small>CDM 7-07/000.00</small></h3>
<p class="pw">Planned, directed, or participated? Don’t investigate it.</p>
<ul class="cb"><li>Respond; advise W/C</li><li>Medical assessment ASAP (refusals only to medical)</li><li>Involved staff don’t escort</li><li>Separate staff until first reports done</li><li>All witnesses: staff, medical/MH, civilians, inmates (incl. “saw nothing”)</li><li>Inmate witnesses away from others</li><li>Photo/video scene; secure all video</li><li>Staff injury photos (or none)</li><li>IAB / CFRT / CFIT / JIU notifications</li></ul>`,
    back: `<h3>REPORTS &amp; VIDEO</h3>
<ul class="cb"><li>First reports before going off duty</li><li>Potential policy violation observed? Consult W/C before going further</li><li>Video helpful after reports reviewed? Video admonishment, then review; changes noted or supplemental</li><li>Hospital: interview physician &mdash; injuries consistent with force?</li><li>Follow up on admission / pending diagnosis</li></ul>
<p class="pw"><b>IAB Force/Shooting Team responding:</b> notify W/C, identify witnesses, keep involved staff apart, preserve scene and evidence. Nothing more.</p>`
  }
},
{
  id: "notify", cat: "investigation", pocket: true,
  title: "Notification Checker",
  sub: "IAB, CFRT, CFIT, and JIU: who to call, and how",
  sources: [{ label: "CDM 7-07/000.00", url: PARS.review }, { label: "CDM 7-07/010.00", url: PARS.cfrt }, { label: "IAB Mandatory Notification Form (rev. 1/16/2024)" }, { label: "CFIT rollout schedule" }, { label: "CIS Bulletin (JIU)" }],
  policy: ["review-iab", "pars-cfrt", "cis-bulletin"],
  forms: ["IAB-MNF"],
  tags: "iab internal affairs cfrt cfit jiu notification rollout roll-out force shooting response team mandatory form hospital fracture head neck death taser tarp extraction staff assault phone on call",
  blocks: [
    { type: "tool", tool: "notify" }
  ],
  print: {
    front: `<h3>IAB: CALL THE IAB LT NOW <small>Lt decides if team responds</small></h3>
<ul><li>Shot intentionally fired at a person / any shooting hitting a person</li><li>Force resulting in hospital admission</li><li>Any death following force; inmate deaths not obviously natural (murder, suicide, OD)</li><li>Skeletal fractures (except minor nose, finger, toe)</li><li>All head strikes with impact weapons</li><li>Standing kick, shod foot, to the head of a person on the ground</li><li>Knee strike causing head to strike a hard object</li><li>Striking a head against a hard fixed object</li></ul>
<p><b>CFIT:</b> all Category 2 and 3 force &mdash; on-call sergeant. <b>IAB:</b> (323) 890-5300.</p>
<p><small>No IAB form if IAB responds. No inmate interview unless the IAB Lt directs.</small></p>`,
    back: `<h3>CFRT &amp; JIU <small>CFRT (323) 526-5510 &middot; after hours DOC (213) 229-2222</small></h3>
<ul><li>Significant injury to an inmate or employee</li><li>Taser, carotid restraint, or TARP</li><li>Extraction or ERT activation with force</li><li>Staff assault involving force</li><li>Head strikes, incl. against hard/fixed objects</li><li>IAB responding (notification only); W/C discretion</li></ul>
<p><small>Significant = more than minor redness, swelling, bruising. Pain counts only for head, neck, spine, or possible internal injury.</small></p>
<p><b>JIU:</b> staff assault, PREA/sexual assault, dorm riot, serious felony assault, death, all arrests/cite-outs. Most come in by PREA/Incident Alert. <b>Call SIB (213) 229-2222</b> for JIU on-call: fresh PREA, significant assault/attempt murder, death.</p>`
  }
},
{
  id: "jiu", cat: "investigation",
  title: "JIU Notifications",
  sub: "When to notify the Jail Investigations Unit, and how (through SIB)",
  sources: [{ label: "CIS JIU on-call assignments (Nov 2026 \u2013 Jan 2027)" }, { label: "CIS Training Bulletin (2/7/2018)" }],
  policy: ["cis-bulletin"],
  tags: "jiu jail investigations unit cis custody investigative services notification prea sexual assault staff assault dorm riot felony attempt murder arrest cite out death sib on call detective",
  blocks: [
    { type: "list", title: "Mandatory JIU notifications", items: ["Assaults on staff", "Sexual assault allegations (PREA, inmate on inmate)", "Dorm riots", "Serious felony assaults", "Inmate deaths", "<b>All</b> arrests and cite-outs"] },
    { type: "text", text: "Most notifications reach JIU through <b>PREA alerts</b> and <b>Incident Alerts</b>." },
    { type: "list", title: "Call JIU for", items: ["Fresh PREA incidents", "Significant assaults or attempted murders", "Inmate deaths"] },
    { type: "warn", text: "<b>Call SIB at <a href=\"tel:+12132292222\">(213) 229-2222</a> and ask for the JIU on-call.</b> SIB has the on-call roster. Do not call JIU personnel directly. Give the incident location and a callback number. Detectives can assist or respond to the facility." }
  ]
},
{
  id: "wcinterview", cat: "investigation", pocket: true,
  title: "W/C Suspect Interview",
  sub: "Record on video: introduction and the three mandatory questions",
  sources: [{ label: "CDM 7-07/000.00 (printed 1/20/2026)", url: PARS.review }, { label: "438 User’s Guide" }],
  policy: ["review-interview"],
  forms: ["SH-J-212F"],
  tags: "watch commander interview suspect inmate questions injuries mandatory video record camera",
  blocks: [
    { type: "tool", tool: "interview", preset: "suspect" },
    { type: "check", title: "Before you start", items: [
      "No involved personnel present (participants, witnesses, directing supervisors) without W/C approval; exigency justified in all supervisors’ reports",
      "Out of sight and sound of other inmates and staff",
      "Not during medical treatment, where practical",
      "Hospitalized (LAC+USC or other)? Interview at the hospital",
      "IAB rollout? No interview unless the IAB Lt directs"
    ]},
    { type: "check", title: "Closing", items: [
      "On-camera visual inspection of every injury, or the lack of injury",
      "Photograph alleged injury areas (consent for areas under clothing)",
      "Note demeanor: under the influence, agitated, cooperative"
    ]},
    { type: "note", text: "Stay neutral, don’t debate, lock them into a statement. In the 438, summarize; don’t transcribe." }
  ],
  print: {
    front: `<h3>W/C SUSPECT INTERVIEW <small>CDM 7-07/000.00</small></h3>
<p><b>Mandatory</b> (even if no apparent injuries):</p>
<ol class="big"><li>Do you have any injuries?</li><li>What are your injuries? <small>(where, how)</small></li><li>Have you been medically treated?</li></ol>
<p><b>Follow-up</b></p>
<ul><li>Pre-existing injuries or medical conditions?</li><li>Taking any medications?</li><li>History of mental illness?</li><li>Alcohol or drugs? What, and when?</li><li>Allegation? Who, what, when, where. Clarify slang.</li></ul>`,
    back: `<h3>SETUP &amp; CLOSING</h3>
<ul class="cb"><li>No involved personnel present without W/C approval (justify exigency in reports)</li><li>Out of sight/sound of others; not during treatment</li><li>Hospitalized? Interview at the hospital</li><li>IAB rollout? Only if IAB Lt directs</li></ul>
<p><b>On camera:</b> rank, name, employee #; date and time; location; introduce personnel; introduce inmate.</p>
<ul class="cb"><li>On-camera inspection of injuries <b>or lack of injury</b></li><li>Photos of alleged injury areas (consent under clothing)</li><li>Note demeanor</li></ul>
<p class="pw">Neutral. Don’t debate. Lock them in. Summarize in the 438.</p>`
  }
},
{
  id: "witness", cat: "investigation",
  title: "Witness Interviews",
  sub: "Record on video: inmate, staff, mental health, and civilian witnesses",
  sources: [{ label: "CDM 7-07/000.00", url: PARS.review }, { label: "Rosas 12.2" }, { label: "438 User’s Guide" }],
  policy: ["review-witness"],
  tags: "witness interview inmate witness mental health staff employee non-employee canvass saw nothing video record camera",
  blocks: [
    { type: "tool", tool: "interview", preset: "witness" },
    { type: "kv", items: [
      ["Employee witnesses", "Anyone with an LA County employee number working for the Department: sworn, Custody Assistants, medical, professional staff. Deputies/CAs usually write a report or memo; <b>video-record</b> interviews of medical, maintenance, and professional staff."],
      ["Non-employee witnesses", "Volunteers, vendors, teachers, and <b>inmates</b>. Identify inmates by booking number."],
      ["Mental health staff", "Interview any MH professional who witnessed the force or tried to resolve it: what they saw and what they tried. Record with their permission."]
    ]},
    { type: "list", title: "Rules", items: [
      "Inmate witnesses are asked to be interviewed, and are interviewed, <b>away from other inmates</b> and involved staff.",
      "You’re not debating; you’re <b>locking them into a statement</b>. Allegations or conflicts must be closed out in the 438.",
      "Have them clarify vague statements and slang; establish where they were and how they saw or heard it.",
      "Several people saw or heard nothing? One summary sentence, then list each name and booking number.",
      "Very large crowd: the W/C sets the scope of the canvass (except IAB rollouts)."
    ]}
  ]
},
{
  id: "medical", cat: "investigation",
  title: "Medical Review",
  sub: "Assessment, physician interview, follow-up",
  sources: [{ label: "CDM 7-07/000.00", url: PARS.review }, { label: "SH-J-212F (rev. 12/2025)" }, { label: "438 User’s Guide" }],
  policy: ["review-medical"],
  forms: ["SH-J-212F"],
  tags: "medical clearance diagnosis physician doctor consistent injuries sh-j-212f chs hospital follow up",
  blocks: [
    { type: "list", items: [
      "Documented medical assessment of every inmate force was used on, ASAP",
      "Any injury, however slight, or an allegation of force: get a medical evaluation",
      "SH-J-212F: supervisor section completed and medical staff told about the force",
      "Supervisor attends the medical review and asks: are the injuries (or lack of them) consistent with the reported force?",
      "Copies of medical paperwork in the package; check they match what the doctor said",
      "Hospitalized or diagnosis pending: follow up; pass to the next shift if not received by end of shift",
      "Injury more serious than first thought? Make any new notifications (IAB)"
    ]},
    { type: "kv", items: [
      ["Evaluation vs. treatment", "Evaluation is an assessment or clinical observation; treatment is actually administering a remedy."],
      ["Pending diagnosis", "Sergeant or higher contacts the treating facility or Correctional Health Services, <a href=\"tel:2138935544\">(213) 893-5544</a>, and documents the findings."],
      ["Chemical agents", "Discomfort from OC is not an injury (code NN), but the affected body part is still captured."]
    ]}
  ]
},

/* --------------------------------------------------------------- REPORTS */
{
  id: "reportreview", cat: "reports",
  title: "Report Review",
  sub: "What every first report must contain",
  sources: [{ label: "CDM 7-07/000.00", url: PARS.review }, { label: "Rosas 15.1–15.7" }, { label: "UOF Investigation Checklist" }],
  policy: ["review-reports"],
  tags: "first report supplemental memo review collaboration cut paste discrepancies video admonishment",
  blocks: [
    { type: "list", title: "Each report describes", items: [
      "Tactics leading up to the force",
      "Attempts to resolve it without force",
      "The inmate’s actions that made force necessary",
      "The specific force used in response",
      "Force used by other members, not just their own",
      "Visible or apparent injuries to everyone involved",
      "Who they notified about using or witnessing force"
    ]},
    { type: "list", title: "Review for", items: [
      "Everyone who used, directed, or witnessed force submitted one (or the W/C designated writers for a large group)",
      "Written before going off duty (exigent delays documented)",
      "Written before viewing video; post-video changes in a supplemental or specifically noted",
      "Discrepancies (dates, times, URN, locations, actions) accounted for. Reports needn’t match, but differences must be addressed",
      "No cut-and-paste and no common wording that suggests collaboration",
      "Crime reports include the elements of the crime"
    ]}
  ]
},
{
  id: "package", cat: "reports", pocket: true,
  title: "Force Package Tracker",
  sub: "Track deadlines for every open force package",
  sources: [{ label: "CDM 7-07/000.00", url: PARS.review }, { label: "Rosas 5.1" }],
  policy: ["review-deadlines"],
  tags: "package deadline tracker 21 days pde 24 hours end of shift first report eforce urn reference calendar",
  blocks: [
    { type: "tool", tool: "packages" }
  ],
  print: {
    front: `<h3>FORCE PACKAGE DEADLINES <small>CDM 7-07</small></h3>
<table class="clock"><tr><td><b>Before off duty</b></td><td>First reports by everyone who used, directed, or witnessed force</td></tr>
<tr><td><b>End of shift</b></td><td>eForce entry</td></tr>
<tr><td><b>24 hours</b></td><td>PDE entry</td></tr>
<tr><td><b>21 days</b></td><td>W/C package to unit commander</td></tr></table>`,
    back: null
  }
},
{
  id: "stat438", cat: "reports",
  title: "438 Quick Reference",
  sub: "Statistical page, checkboxes, narrative format",
  sources: [{ label: "SH-R-438P User’s Guide (rev. 7/2/15)" }],
  policy: ["guide-438"],
  forms: ["SH-R-438", "SH-R-438-C1"],
  tags: "438 statistical page codes body part injury code 5150 mental history employee witness narrative arial",
  blocks: [
    { type: "list", title: "Statistical page", items: [
      "Capture every affected body part and every injury.",
      "One statistical code per box.",
      "Each force type / body part combination only once. Not a blow-by-blow; no action-reaction needed.",
      "Don’t capture what a suspect does to a non-employee victim.",
      "Chemical agents cause no injury (NN) but do affect a body part.",
      "Anyone affected by Department force, intentional or not, is a “suspect” for the 438.",
      "A deputy/CA who receives force but uses none is still an involved employee."
    ]},
    { type: "kv", items: [
      ["Mental History box", "Check only when you’ve verified prior mental illness (past calls, their statement, family, MH professional). Explain the basis in the narrative."],
      ["5150 a factor in force?", "Yes or No for every suspect. “Yes” = alleged to meet 5150 criteria <b>and</b> it was a factor in the force. Based on your observations; doesn’t require the Mental History box."],
      ["Narrative format", "12 pt Arial, no indents, one blank line between paragraphs."],
      ["Opinions", "The authoring sergeant doesn’t offer conclusions on the force; the W/C does."]
    ]}
  ]
},
{
  id: "rosasaudit", cat: "reports",
  title: "Rosas Packet Self-Audit",
  sub: "Run before you submit: what CCSB reviewers check",
  sources: [{ label: "CCSB Rosas Use of Force Packet Review" }, { label: "Use of Force Package Checklist" }],
  policy: ["ccsb-audit"],
  tags: "rosas audit ccsb compliance packet review checklist self-check",
  blocks: [
    { type: "check", title: "Planned force", items: [
      "Supervisor called to approve and direct",
      "Medical on scene or standby",
      "Video recorded",
      "Mental health present before force; MH witness interviewed",
      "Medical file checked before chemicals/Taser",
      "Medical/MH order: prescriber notified and given a chance to de-escalate",
      "Severely mentally disabled: chemicals discontinued after a failed initial burst",
      "Cooling-off period, then a renewed non-force attempt"
    ]},
    { type: "check", title: "The force", items: [
      "Supervisor called as soon as time and circumstances permitted",
      "Last resort, minimal force, ended as resistance decreased",
      "No provocation, slurs, humiliation, punishment, or retaliation",
      "Restrained or fixed-object inmate: criteria met and articulated",
      "Waited for chemical agents to take effect before more force",
      "No chemical/electronic device after resistance ended",
      "No weight on the back/shoulders impairing breathing"
    ]},
    { type: "check", title: "Reports, witnesses, medical", items: [
      "All reports written before video and before end of shift",
      "Members separated until reports done",
      "Admonishments given and documented before video",
      "Inconsistencies clarified",
      "Inmate witnesses interviewed away from other inmates",
      "Involved staff did not escort and were not at interviews",
      "Medical assessment of each inmate ASAP",
      "Photos of injuries or no injuries"
    ]},
    { type: "check", title: "Package", items: [
      "URN and stat code on every page; page numbering correct",
      "Reference #, eLOTS, and PDE numbers drawn",
      "Correct category; force on page 1 matches the statistical page",
      "IAB/CFRT/CFIT notifications required? Made and recorded",
      "Warnings given (Taser, OC)",
      "Escorting personnel named in the 438",
      "W/C reviewed all reports and video and gave a definite opinion",
      "Debrief done: where, when, with whom",
      "Within the time frame"
    ]}
  ]
},
{
  id: "crimereports", cat: "reports",
  title: "Crime Reports & Stat Codes",
  sub: "Custody assault codes, gassings, do and don’t",
  sources: [{ label: "CIS Training Bulletin: Writing of Crime Reports (2/7/2018)" }],
  policy: ["cis-bulletin"],
  tags: "stat code 054 058 057 056 145 144 146 147 243.9 gassing assault adw 457 458 682 683 disturbance jiu crime report",
  blocks: [
    { type: "table", title: "Assault stat codes", head: ["Situation", "Deputy / CA victim", "Other civilian staff", "Inmate vs. inmate"], rows: [
      ["ADW – knife", "056", "052", "052"],
      ["ADW – other weapon / <b>gassing</b>", "057", "053", "053"],
      ["ADW – hands, feet, fist", "058", "054", "054"],
      ["Non-aggravated", "145 (obstruct/resist/battery on PO)", "144", "144"],
      ["Domestic violence", "—", "—", "050 (agg.) / 146 (non-agg.)"],
      ["Threatening a public official", "147 (all staff, incl. medical)", "147", "—"]
    ]},
    { type: "kv", items: [
      ["Gassings", "Use <b>243.9 PC</b> for all gassings."],
      ["Suicide / attempt", "457 or 458; check the method on the Crime Analysis Form."],
      ["Disturbance", "Major 683, Minor 682 (CDM 4-01/010.10, 4-01/010.15)."],
      ["Never for assaults/gassings", "399 (other misdemeanors), 339 (other felonies), 444 (suspicious circumstances) when a victim is named."]
    ]},
    { type: "list", title: "Always", items: [
      "Specific location of occurrence with module/dorm, not your assignment.",
      "Actual date and time of the incident, not the report date.",
      "Employee victim: “EMP# XXXXXX” in the driver’s license field.",
      "Booking and CII numbers in the Business/School Address section.",
      "Elements of the charge in the narrative; stat codes match the charges.",
      "Note whether the victim desires prosecution.",
      "Notify JIU by email: serious felonies, staff assaults, sexual assaults, phones/wireless devices, in-custody arrests."
    ]},
    { type: "list", title: "Never write", items: [
      "“L.A. County Jail Inmate” as contact information",
      "“Refer to Inmate Injury Report” — describe the injuries",
      "“Mental Observation” as housing",
      "“Rehoused in discipline module pending DRB”",
      "That you Mirandized witnesses or victims (don’t)"
    ]}
  ]
},

/* ----------------------------------------------------------- INMATE DEATH */
{
  id: "inmatedeath", cat: "death", pocket: true,
  title: "Inmate Death: Step by Step",
  sub: "Scene, notifications, SH-J-431, and the Inmate Death Book",
  sources: [{ label: "CDM 4-10/050.00 (printed 12/13/2023)", url: "https://pars.lasd.org/Viewer/Manuals/14249/Content/19111" }, { label: "Bulletin 2021-11 (rev. 12/14/2021)" }, { label: "SH-J-431 (rev. 05/2022)" }, { label: "CDM 5-03/060.00" }, { label: "MPP 5-03/180.05" }],
  policy: ["death-cdm-wc", "death-bulletin", "death-cdm-next", "death-medical"],
  forms: ["SH-J-431"],
  tags: "inmate death dead deceased died homicide coroner pronounced next of kin sh-j-431 sh-j-430 chief memo death book timeline safety checks title 15 ccsb notification cpr narcan",
  blocks: [
    { type: "tool", tool: "death" }
  ],
  print: {
    frontSide: true,
    front: `<h3>INMATE DEATH BOOK</h3>
<ul class="cb dbk"><li>SH-J-430 Inmate Info Sheet</li><li>SH-J-431 W/C In-Custody Death Reporting Form</li><li>Chief&rsquo;s Memo</li><li>SH-R-49 and supplementals (as determined by Homicide)</li><li>Inmate Injury/Illness Report</li><li>Timeline of Events (arrest date/time, agency, officers, safety checks since last known alive)</li><li>Request for Medical Information/Records (sealed)</li><li>DMV information</li><li>Arrest Report</li><li>CCHRS</li><li>RAPS</li><li>LACRIS</li><li>Booking Jacket copy from IRC</li><li>Time copy of In-Service</li><li>Inmate History Log</li><li>Inmate Info / AJIS (MC01, SI01, IC01, IC10, DA01)</li><li>Module List (Purge, FC05)</li><li>Module Row Safety Check Log</li><li>Video/pictures of scene; witness info/statements</li><li>Major Incident Log (SH-R-620)</li><li>IAB Mandatory Notification Form</li><li>Involved Employee Form (to CCSB)</li><li>Facility emails</li><li>CCTV: 4+ T-15 checks pre-discovery (facility: 8 hrs)</li><li>Custody radio recordings</li></ul>
<p class="dnh"><b>Notes</b></p>
<ul class="cb dbk"><li>Seal the scene ASAP; preserve evidence</li><li>Call the Captain immediately</li><li>Work as a team; delegate: phones, incident log, timeline</li><li>Keep a timeline board</li><li>Private room: phone, copier, computer (OPS/Briefing Rm)</li><li>Make notifications per policy; document how and when</li><li>Safety check quality and timing will be at issue. Have an answer ready.</li><li>3 packets: Homicide, CCSB, Facility Ops (facility: 8 copies)</li></ul>`,
    back: `<h3>INMATE DEATH: NOTIFICATIONS <small>Phone ASAP &middot; MPP: within 30 min &middot; SH-J-431 order</small></h3>
<table class="dnt"><tr><td>Unit Cmdr; Area Cmdr; Division Chief</td><td>______________</td></tr><tr><td>Homicide Bureau</td><td>(323) 890-5500</td></tr><tr><td>CIS / CIS K-9 Sgt (overdose)</td><td>407-6522 / 326-2881</td></tr><tr><td>IAB on-call Lt</td><td>(323) 890-5300</td></tr><tr><td>IRC Watch Deputy</td><td>(213) 680-6958</td></tr><tr><td>CCSB (wkdays 0600&ndash;1600 / after hrs)</td><td>(213) 893-6755 / 703-0005</td></tr><tr><td>SIB / Operations Center</td><td>229-2222 / 229-3392</td></tr><tr><td>Medical Command Center</td><td>(213) 757-5000</td></tr><tr><td>RMB Civil Litigation</td><td>(323) 890-5400</td></tr><tr><td>JIU on-call (ask SIB)</td><td>(213) 229-2222</td></tr></table>
<p><b>Have ready:</b> name, booking #, URN / ref #, time pronounced and by whom, any force, Title 15 check intervals, FC05 and AJIS printouts, brief synopsis.</p>
<p><b>Written:</b> Chief&rsquo;s Memo (SH-AD-32A); SH-J-431 and Involved Employee Form to CCSB (ccsbdeathrevteam@lasd.org); IAB Mandatory Notification Form if applicable.</p>
<p><b>431 synopsis:</b> no cause of death. The Coroner determines it.</p>`
  }
},

/* ------------------------------------------------------------- REFERENCE */
{
  id: "contacts", cat: "reference",
  title: "Contacts",
  sub: "Phone numbers, hours, and the CFIT on-call schedule",
  sources: [{ label: "CDM 7-07/010.00", url: PARS.cfrt }, { label: "SH-J-212F" }, { label: "CFIT rollout schedule" }],
  tags: "contacts phone number call on call cfit cfrt iab jiu chs sib hours",
  blocks: [
    { type: "tool", tool: "contacts" }
  ]
},
{
  id: "settings", cat: "reference",
  title: "Settings & My Info",
  sub: "Your name and number, timer voice, splash screen",
  sources: [],
  tags: "settings my info name rank employee number voice speech reminders splash",
  blocks: [
    { type: "tool", tool: "settings" }
  ]
},
{
  id: "about", cat: "reference",
  title: "About This App & Policy Checks",
  sub: "Sources, check dates, and how updates work",
  sources: [{ label: "PARS Public: Custody Division Manual", url: PARS.cdm }],
  tags: "about policy update watcher source verify disclaimer",
  blocks: [
    { type: "text", text: "WWASD? is a quick-reference tool built from the Custody Division Manual, the Manual of Policy and Procedures, and the Use of Force Investigations for Sergeants course handouts. <b>It does not replace policy.</b> Each card lists its sources; tap a source to open it on PARS Public. “Show policy text” gives the exact wording where available, or a labeled summary with a link." },
    { type: "kv", items: [
      ["Content checked", APP.checked],
      ["Version", APP.version],
      ["Policy watcher", "Once a week an automatic check compares each linked policy page with the version the cards were built from. If one changes, the card shows a yellow “Policy revised – under review” banner until the content is reviewed and approved."],
      ["Your data", "My Info, timers, recordings, force packages, and inmate death incidents stay on this device. Nothing is sent anywhere."]
    ]},
    { type: "tool", tool: "share" }
  ]
}
];

/* ------------------------------------------------- TOOL DATA ---------- */

const LIMIT_TECHNIQUES = [
  { id: "head", label: "Strike/punch to face, head, or neck", policy: "lof-head",
    groups: [{ crit: ["Inmate is physically assaultive", "Imminent danger of serious injury and/or death", "Other techniques would be ineffective"] }],
    notes: ["Never in retaliation for conduct that no longer poses an imminent threat.",
            "<b>Spitting:</b> only while spitting is in process, other techniques would be ineffective, and the conduct poses an imminent danger of serious injury. Stop once spitting ends.",
            "<b>Biting:</b> not allowed if the inmate stopped biting, has no reasonable opportunity to bite, or the biting poses no imminent danger of serious injury.",
            "<b>Fighting stance alone:</b> never justifies a head strike.",
            "<b>Other options:</b> body strikes, takedowns, command presence, warnings, persuasion, delay, repositioning, barriers, distance, OC or Taser, more staff and resources."] },
  { id: "kicks", label: "Kicks", policy: "lof-kicks",
    groups: [
      { title: "Inmate on the ground", crit: ["Inmate is physically assaultive", "Imminent danger of serious injury and/or death", "Other techniques would be ineffective"] },
      { title: "Standing inmate, above the knee", crit: ["Inmate is physically assaultive", "Imminent danger of serious injury and/or death", "Other techniques would be ineffective"] },
      { title: "Standing inmate, below the knee", crit: ["Inmate is physically assaultive", "Kick is necessary to create distance and prevent potential injury"] }
    ],
    notes: ["A standing kick to the head of someone on the ground is <b>deadly force</b>.",
            "<b>Other options:</b> body strikes, takedowns, command presence, warnings, persuasion, delay, repositioning, barriers, distance, OC or Taser, more staff and resources."] },
  { id: "restrained", label: "Strike, Taser, or chemical agent on a restrained inmate", policy: "lof-restrained",
    groups: [{ crit: ["Inmate is physically assaultive or self-injurious", "Imminent danger of serious injury and/or death", "Other techniques to control the inmate would be ineffective"] }],
    notes: ["<b>Restrained to a fixed object and assaultive:</b> personnel are to create distance and request a supervisor rather than use these force options, unless immediate intervention is required.",
            "<b>Other options:</b> command presence, warnings, persuasion, delay, repositioning, control holds, takedowns, barriers, distance, more staff and resources."] },
  { id: "deadly", label: "Impact weapon to head/neck, head into hard object, standing kick or knee to head", policy: "lof-deadly", deadly: true,
    notes: ["Only if the member can reasonably articulate that the circumstances justify deadly force under PC 835a(c)(1)."] },
  { id: "pregnant", label: "Special weapon, Taser, or chemical agent on a known pregnant inmate", policy: "lof-deadly", deadly: true,
    notes: ["Only if deadly force is justified. Never intentionally expose to chemical agents."] }
];

const LESS_LETHAL = [
  { name: "40mm eXact iMpact", min: 5, max: 120, target: "Low center mass", tags: ["Direct fire only"] },
  { name: "40mm eXact iMpact LE Extended Range", min: 33, max: 230, target: "Low center mass", tags: ["Direct fire only"] },
  { name: "40mm Direct Impact OC", min: 5, max: 120, target: "Low center mass", tags: ["Direct fire only"] },
  { name: "40mm SAGE Crush Nose OC", min: 5, max: 120, target: "Low center mass", tags: ["Direct fire only"] },
  { name: "PepperBall TAC-SA Pro (on a person)", min: 3, max: 60, target: "Low center mass and extremities", tags: ["Direct fire"], note: "If the preferred target is obstructed: back, arms, legs." },
  { name: "PepperBall FTC (on a person)", min: 3, max: 60, target: "Low center mass and extremities", tags: ["Direct fire"], note: "If the preferred target is obstructed: back, arms, legs." },
  { name: "PepperBall LIVE-X (against a hard object)", min: 0, max: 150, target: "Wall, floor, or ceiling to saturate the area with chemical agent", tags: ["Area saturation"] },
  { name: "FN 303", min: 3, max: 164, target: "3–12 ft: thighs. 12–164 ft: low center mass and extremities", tags: ["Direct fire"], zones: [[3, 12, "Thighs"], [12, 164, "Low center mass and extremities"]], note: "If the preferred target is obstructed: back, arms, legs." },
  { name: "Taser X26P", min: 0.33, max: 25, ideal: [7, 12], target: "Front: lower torso, large muscles, split the beltline. Back: below the neck, large muscles, split the beltline.", tags: ["Not a special weapon"], minLabel: "4 in (to let blast doors clear)" },
  { name: "Taser 10", min: 0, max: 40, target: "Front: lower torso, large muscles, split the beltline. Back: below the neck, large muscles, split the beltline.", tags: ["Not a special weapon"] },
  { name: "MK-46 OC", min: 12, max: 25, maxLabel: "25–30 ft", target: "Upper torso and face. 3-second bursts, 6 seconds total", tags: ["Special weapon"] },
  { name: "MK-9 OC (Phantom Fogger)", min: 6, max: 18, maxLabel: "18–21 ft", target: "Upper torso and face. 3-second bursts, 6 seconds total", tags: ["W/C authorized", "Status conflicts on chart"] },
  { name: "MK-3 OC", min: 3, max: 10, maxLabel: "10–12 ft", target: "Upper torso and face. 3-second bursts, 6 seconds total", tags: ["Not a special weapon"] },
  { name: "Stinger grenade (Stingball)", area: true, target: "Riot / crowd control. 50-foot blast radius", tags: [] },
  { name: "Inert Blastball", area: true, target: "Riot / crowd control. Diversionary, no pellets", tags: [] },
  { name: "OC Blastball", area: true, target: "Riot / crowd control. Diversionary, OC chemical agent", tags: [] },
  { name: "CS Blastball", area: true, target: "Riot / crowd control. Diversionary, CS chemical agent", tags: ["W/C authorized"] }
];

/* Notification checker. u: units triggered.
   IAB-CALL = immediate verbal to IAB Lt (IAB decides on response; no form if IAB responds)
   IAB-FORM = verbal to IAB Lt + Mandatory Notification Form
   CFRT = W/C notifies CFRT Lt by phone        JIU = email notification */
const NOTIFY_ITEMS = [
  { g: "Force & injuries", t: "Force resulting in admission to a hospital", u: ["IAB-CALL", "CFRT"] },
  { g: "Force & injuries", t: "Any death following a use of force", u: ["IAB-CALL"] },
  { g: "Force & injuries", t: "Skeletal fracture caused by a member (other than minor nose, finger, toe)", u: ["IAB-CALL", "CFRT"] },
  { g: "Force & injuries", t: "Minor skeletal fracture (nose, finger, toe) caused by a member", u: ["IAB-FORM", "CFRT"] },
  { g: "Force & injuries", t: "Significant injury to an inmate or employee (more than minor redness, swelling, or bruising)", u: ["CFRT"] },
  { g: "Force & injuries", t: "Head, neck, or spine pain complaint, or possible internal injury", u: ["CFRT"] },
  { g: "Force & injuries", t: "Head or neck injury / complaint resulting in medical evaluation or treatment (not OC contamination)", u: ["IAB-FORM", "CFRT"] },
  { g: "Head strikes", t: "Head strike with an impact weapon", u: ["IAB-CALL", "CFRT"] },
  { g: "Head strikes", t: "Standing kick with a shod foot to the head of a person on the ground", u: ["IAB-CALL", "CFRT"] },
  { g: "Head strikes", t: "Kick with a shod foot to the head (any position)", u: ["IAB-FORM", "CFRT"] },
  { g: "Head strikes", t: "Knee strike causing the head to strike the ground or a hard object", u: ["IAB-CALL", "CFRT"] },
  { g: "Head strikes", t: "Knee strike to the head", u: ["IAB-FORM", "CFRT"] },
  { g: "Head strikes", t: "Striking a person’s head against a hard, fixed object", u: ["IAB-CALL", "CFRT"] },
  { g: "Head strikes", t: "Push, shove, or takedown causing the head to hit a hard object", u: ["IAB-FORM", "CFRT"] },
  { g: "Head strikes", t: "Head strike with hands or fists", u: ["CFRT"] },
  { g: "Techniques & events", t: "Taser use", u: ["CFRT"] },
  { g: "Techniques & events", t: "Carotid restraint", u: ["IAB-CALL", "CFRT"] },
  { g: "Techniques & events", t: "TARP application", u: ["CFRT"] },
  { g: "Techniques & events", t: "Inmate extraction or ERT activation involving force", u: ["CFRT"] },
  { g: "Techniques & events", t: "Staff assault involving force", u: ["CFRT", "JIU"] },
  { g: "Techniques & events", t: "Large party situation with Category 2 or 3 force", u: ["IAB-FORM"] },
  { g: "Techniques & events", t: "Use of improvised weapons and/or techniques", u: ["IAB-FORM"] },
  { g: "Techniques & events", t: "Any of the IAB-listed force by another agency, witnessed by a member", u: ["IAB-FORM"] },
  { g: "Shootings & deaths", t: "Shot intentionally fired at a person, or any shooting that hits a person", u: ["IAB-CALL"] },
  { g: "Shootings & deaths", t: "Any other shooting (unintentional discharge, warning shot, animal)", u: ["IAB-FORM"] },
  { g: "Shootings & deaths", t: "Inmate death not from obvious natural causes (murder, suicide, overdose)", u: ["IAB-CALL", "JIU-CALL"] },
  { g: "Shootings & deaths", t: "Any inmate death; any death following contact with a member", u: ["IAB-FORM", "JIU-CALL"] },
  { g: "Crimes & personnel", t: "Serious felony assault or crime", u: ["JIU"] },
  { g: "Crimes & personnel", t: "Significant assault or attempted murder", u: ["JIU-CALL"] },
  { g: "Crimes & personnel", t: "Assault on staff (with or without force by staff)", u: ["JIU"] },
  { g: "Crimes & personnel", t: "Sexual assault allegation (PREA, inmate on inmate)", u: ["JIU"] },
  { g: "Crimes & personnel", t: "Fresh PREA incident", u: ["JIU-CALL"] },
  { g: "Crimes & personnel", t: "Dorm riot", u: ["JIU"] },
  { g: "Crimes & personnel", t: "Recovered cell phone / wireless device", u: ["JIU"] },
  { g: "Crimes & personnel", t: "Any arrest or cite-out", u: ["JIU"] },
  { g: "Crimes & personnel", t: "Member relieved of duty or arrested; DV arrest, detention, or allegation involving a member", u: ["IAB-FORM"] },
  { g: "Other", t: "IAB is responding", u: ["CFRT"] },
  { g: "Other", t: "W/C discretion: notify CFRT", u: ["CFRT"] }
];

const TIMER_PRESETS = {
  wrap: {
    name: "WRAP", say: "WRAP",
    pre: [
      "Immediate threat present (violent/resisting, or intent + present capability)",
      "Not known pregnant; no suspected neck or back injury",
      "On-duty W/C verbal authorization (absent emergency)",
      "Placement video recorded",
      "Sergeant or above present at placement"
    ],
    recurring: [
      { id: "check", label: "Deputy/CA safety check", say: "safety check", every: 15 },
      { id: "sgt", label: "Sergeant authorization for continued retention", say: "sergeant authorization", every: 30, auth: true }
    ],
    milestones: [
      { id: "health", label: "Healthcare assessment (clinic)", say: "healthcare assessment", at: 60, done: true },
      { id: "remove1", label: "Attempt removal by 1 hour", say: "one hour, attempt removal", at: 60, reason: true },
      { id: "max", label: "2-hour maximum: remove. No extension.", say: "two hour maximum, remove now", at: 120, hard: true }
    ],
    maxMinutes: 120,
    endLabel: "Removed from WRAP",
    endNote: "Sergeant present at removal. Provide any missed meal.",
    form: "SH-J-480"
  },
  chair: {
    name: "Safety Chair", say: "Safety chair",
    pre: [
      "Violent, self-destructive, or high security risk",
      "Less restrictive alternatives failed or ineffective",
      "Not pregnant",
      "On-duty W/C authorization (absent exigency); W/C Log entry",
      "Sergeant (permanent rank) present at placement",
      "Video recorded; property removed except jail clothing"
    ],
    recurring: [
      { id: "check", label: "Safety check (health, straps, circulation)", say: "safety check", every: 15 },
      { id: "vitals", label: "Vital signs (medical)", say: "vital signs", every: 60, offset: 60 }
    ],
    milestones: [
      { id: "health", label: "Healthcare assessment (immediately if force, struggle, or pain)", say: "healthcare assessment", at: 60, done: true }
    ],
    extendable: true,
    endLabel: "Removed from chair",
    endNote: "Evaluate any pain complaint or visible injury on release.",
    form: "SH-R-637"
  }
};

const INTERVIEW = {
  suspect: {
    title: "Record suspect interview",
    introEnd: "(Introduce inmate.)",
    sections: [
      { title: "Mandatory — ask even if there are no apparent injuries", qs: [
        "Do you have any injuries?",
        "What are your injuries? <small>(where on the body, and how they got them)</small>",
        "Have you been medically treated?"
      ]},
      { title: "Follow-up", qs: [
        "Do you have any pre-existing injuries or medical conditions?",
        "Are you taking any medications?",
        "Do you have any history of mental illness?",
        "Have you had any alcohol or drugs? What, and when?",
        "Allegation? Who, what, when, where. <small>Have them clarify vague statements or slang.</small>"
      ]}
    ]
  },
  witness: {
    title: "Record witness interview",
    introEnd: "(Introduce witness.)",
    types: {
      inmate: { label: "Inmate", willing: true, extra: [] },
      staff: { label: "Staff", extra: [] },
      mh: { label: "Mental health", consent: true, extra: ["What did you do to try to resolve the situation without force?"] },
      civilian: { label: "Civilian", extra: [] }
    },
    qs: [
      "What happened?",
      "Did you see or hear the incident? What did you see or hear?",
      "Where were you when it happened?"
    ],
    reminder: "Away from other inmates and involved staff. Clarify vague statements and slang. Lock them in; don’t debate."
  }
};

/* ---------------------------------------------------------------- HOW TO USE
   Instructions behind the "How to use" button on pages with tools. Each step: [title, text]. */
const TIMER_HOWTO = [
  ["Start the timer", "Tap <b>Start: placed now</b> when the inmate is placed. The clock and every due time run from that moment."],
  ["Log as you go", "When a check is done, tap <b>Done</b>. Use <b>+ comment</b> to add a note to the check. Your name and employee # come from <b>My Info</b> in Settings, so fill that in first."],
  ["Watch the colors", "Yellow means due within 2 minutes. Red means overdue. Voice reminders announce what is due on any page while the app is open. Choose Voice, Beep, Vibrate, or Silent at the bottom, or <b>Mute 5 min</b>."],
  ["Medical entry", "When healthcare staff assess the inmate, tap <b>Medical entry</b> and hand them the phone. They choose the result, enter their name, title, and employee or license #, and save. The entry locks. A correction is a new entry."],
  ["Fluids, restroom, exercise", "Under <b>Inmate was provided</b>, tap the item, then Provided, Refused, or Not provided. Refused or not provided needs a reason."],
  ["Form details", "Open <b>Form details</b> to fill in the header, personnel, locations, and force questions for the form. Fill them any time, on any phone."],
  ["Work with partners", "Each phone keeps its own copy. To join or merge: one person taps <b>Show my QR</b>, the other taps <b>Scan partner’s QR</b>. Then switch so both phones have everything. Merge at every relief. Long logs show a few codes that change automatically; keep the camera on the screen. No camera? Use <b>Send as file</b> and <b>Open file</b>."],
  ["Before you merge", "Your phone only knows about entries it has. If a partner did a check you haven’t merged, your phone still shows it due. If you are together, one of you can mute so reminders aren’t doubled."],
  ["Finish", "Tap the red removal button when the inmate is removed (tap twice to confirm). Then <b>Email form (PDF)</b> opens your phone’s share menu with the form attached; send it from department email only. <b>Save / print PDF</b> saves a copy."],
  ["Start over", "<b>New / reset</b> (tap twice) clears this timer from this phone only."]
];
const IV_HOWTO = [
  ["Set up once", "Fill in <b>My Info</b> in Settings (rank, name, employee #). The introduction uses it."],
  ["Before recording", "Enter the <b>Location</b> and, if you want it in the file name, the <b>Booking #</b>. Check <b>Stamp date, time, and my name</b> to burn them into the video."],
  ["Camera", "Tap <b>Turn on camera</b>. It starts on the rear camera; the round-arrow button switches cameras. Allow the camera when the phone asks."],
  ["Camera window", "Tap the small window to enlarge it; tap again to shrink it. Drag it to any corner. Set the default corner and size in Settings › Interview camera."],
  ["Record", "Tap <b>Record</b>. Read the introduction on screen; the date and time fill in when recording starts. Scroll through the questions while recording. The camera and the Stop button stay on screen."],
  ["Stop and save", "Tap <b>Stop</b>. The video saves to the phone’s Downloads. Use <b>Save again</b> or <b>Share / move</b> if needed."],
  ["If the app closes", "Recording is saved in pieces as you go. If the app closes before you stop, reopen this page and tap <b>Save it now</b>."],
  ["Camera blocked?", "The page explains why and how to allow it. On a county phone, IT may need to turn the camera on. Interview without video until then."]
];
const HOWTO = {
  wrap: { title: "WRAP timer", steps: TIMER_HOWTO },
  chair: { title: "Safety Chair timer", steps: TIMER_HOWTO.concat([["Extensions", "Before the 2-hour mark, tap <b>Extend 2 hrs</b> and enter who approved it and why. Then have healthcare staff make the extension assessment with <b>Medical entry</b>. <b>Inmate calm</b> starts the 30-minute clock for the removal decision."]]) },
  wcinterview: { title: "W/C Suspect Interview", steps: IV_HOWTO.concat([["Questions", "Ask the three mandatory questions even if there are no apparent injuries. Follow-up questions are below them."]]) },
  witness: { title: "Witness Interviews", steps: IV_HOWTO.concat([
    ["Witness type", "Choose Inmate, Staff, Mental health, or Civilian. The prompts and questions change to match."],
    ["Consent and willingness", "Mental health staff are asked for permission to record. Inmates are asked if they are willing to be interviewed. If they decline, the screen tells you what to state on camera."],
    ["More than one witness", "While recording, tap <b>Next witness</b> to mark where each new witness starts. The times are listed on the page."]
  ]) },
  package: { title: "Force Package Tracker", steps: [
    ["Add a package", "Tap <b>+ New package</b>. Only the incident date and time are required. Add the URN, reference #, eForce tracking #, inmates and booking numbers, and a note as you have them."],
    ["Deadlines", "Each package tracks First reports, eForce entry, PDE entry (24 hours), and the W/C package (21 days). Check each one off when done."],
    ["Colors", "Red is overdue. Amber is due within 3 days. Green is on track. Overdue and due-soon packages also show on the home screen and in the header."],
    ["Calendar reminders", "Open a package and tap <b>Add to calendar</b>. Reminders come the day before at 0800 and the morning it’s due. They show only the URN and reference #."],
    ["Phone notification", "Optional: Settings › Package reminders shows a notification when you open the app and something is overdue or due soon."],
    ["Finish", "Tap <b>Mark complete</b> to move it to Completed. <b>Reopen</b> brings it back. <b>Delete</b> removes it. Packages stay on this phone only."]
  ] },
  inmatedeath: { title: "Inmate Death", steps: [
    ["Reference anytime", "The <b>Steps</b> tab works without starting anything: medical response, the first minutes, the command post, and notifications."],
    ["Start an incident", "Tap <b>Start inmate death incident</b> to log calls and track the book on this phone. Tap <b>Pronounced now</b>, or enter the time on the SH-J-431 tab, to start the 30-minute notification clock."],
    ["Assign roles", "On the Steps tab, enter who has the phones, the incident log, the timeline, the book, and the scene."],
    ["Calls", "Call in SH-J-431 order. Enter the person contacted and tap <b>Log</b> to record the time. Log written notifications with <b>Sent</b>. <b>Copy for SH-J-431</b> copies it all."],
    ["Homicide and SH-J-431", "The <b>Homicide</b> tab has the questions Homicide will ask. The <b>SH-J-431</b> tab holds the form information; days in custody are figured for you."],
    ["Involved staff", "On the <b>Involved Staff</b> tab, list every employee involved and check what each did (discovery, assessment, first aid, CPR, AED, breaths, Narcan). Print it or copy it for the Involved Employee Form to CCSB."],
    ["Book and print", "<b>Book</b> is the Inmate Death Book checklist (3 packets per CCSB; facility practice 8 copies). <b>Print</b> makes the cover page, the table of contents and tab pages, the prefilled medical records request, and the SH-J-431 information sheet."],
    ["Finish", "<b>What Happens Next</b> shows what other units handle. <b>Close this incident</b> (tap twice) clears it from this phone."]
  ] },
  notify: { title: "Notification Checker", steps: [
    ["Check what happened", "Tap every item that applies. The results show who to notify and how."],
    ["Force category", "Set the force category at the top. CFIT is notified on all Category 2 and 3 force; the CFIT box shows today’s on-call sergeant."],
    ["Read the results", "Red is an immediate call. Amber is a call or form. Blue is JIU. Phone numbers are tap-to-call, and CFRT switches to the after-hours number automatically."],
    ["Filter", "The All / IAB / CFRT / CFIT / JIU tabs narrow the list to one unit."],
    ["Start over", "<b>Clear</b> unchecks everything."]
  ] }
};
