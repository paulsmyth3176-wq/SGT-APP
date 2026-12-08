/* =====================================================================
   WWASD? — INMATE DEATH CONTENT
   Sources: CDM 4-10/050.00 (printed 12/13/2023), Custody Operations
   Informational Bulletin 2021-11 (rev. 12/14/2021), SH-J-431 (rev. 05/2022),
   CDM 5-03/060.00, MPP 5-03/180.05, and the facility Inmate Death Book
   contents and notes.
   ===================================================================== */

const DEATH = {
  copies: 8,

  // Step 1 — before death is pronounced
  medical: [
    "Radio the clinic and/or Main Control: nature of the emergency (unresponsive, hanging, seizure), location, request medical and an <b>AED</b>.",
    "Enough personnel present before entering; use PPE when feasible.",
    "<b>CPR</b> if not breathing and no pulse. Continue until the inmate is breathing or medical staff/paramedics take over.",
    "<b>Unresponsive: administer Narcan</b> (Naloxone nasal spray).",
    "Use the AED if unresponsive, not breathing, or no pulse.",
    "Don’t make a medical diagnosis; assess and keep giving aid."
  ],

  // Step 2 — first minutes after death is pronounced
  first: [
    "<b>Seal off the crime scene</b> and preserve evidence. Clear the immediate area of inmates.",
    "<b>Call the Captain immediately.</b>",
    "Do not move or disturb the body or surrounding items, except to confirm death.",
    "Isolate inmates who were in the area, in the cell, or had a line of sight, until Homicide interviews them.",
    "Start the <b>Major Incident Log</b>.",
    "<b>W/C prints the e-UDAL report immediately</b> (Bulletin 2021-11 lists it in the packet).",
    "Request a <b>URN</b> for the death report. The report may <b>not</b> be deferred."
  ],

  // Step 3 — command post
  command: [
    "Work from a private room with a phone, copier, and computer (OPS or the Briefing Room).",
    "Work as a team and delegate. This information is needed ASAP.",
    "Keep a timeline board as information comes in.",
    "Make notifications as described in policy and document how and when each was made.",
    "Keep in mind the quality and timeliness of Safety Checks will be at issue. <b>Have an answer ready.</b>"
  ],
  roles: [
    { id: "phones", label: "Phones" },
    { id: "log", label: "Incident log" },
    { id: "timeline", label: "Timeline" },
    { id: "docs", label: "Gathering the book" },
    { id: "scene", label: "Scene / handling sergeant" }
  ],

  // Step 4 — telephone notifications (SH-J-431 order). contact: id in CONTACTS
  calls: [
    { id: "uc", label: "Unit Commander (Captain)", note: "Call immediately", phone: "" },
    { id: "area", label: "Area Commander", phone: "" },
    { id: "divchief", label: "Division Chief", phone: "" },
    { id: "homicide", label: "Homicide Bureau", contact: "homicide", note: "Use the Homicide call sheet" },
    { id: "cis", label: "Custody Investigative Services (CIS)", contact: "cis", note: "Suspected overdoses" },
    { id: "cisk9", label: "CIS K-9 Sergeant", contact: "cisk9", note: "Suspected overdoses" },
    { id: "iab", label: "IAB on-call Lieutenant", contact: "iab", note: "Deaths following contact with a member; MPP 3-10/100.00 and 3-10/110.00 circumstances" },
    { id: "irc", label: "IRC Watch Deputy", contact: "irc", note: "Also ask the IRC W/C to copy the booking jacket" },
    { id: "ccsb", label: "CCSB", contact: "ccsb" },
    { id: "sib", label: "Sheriff’s Information Bureau (SIB)", contact: "sib", note: "HQ Ops Log entry" },
    { id: "ops", label: "Operations Center", contact: "ops" },
    { id: "medcmd", label: "Sheriff’s Medical Command Center", contact: "medcmd" },
    { id: "rmb", label: "RMB – Civil Litigation Unit", contact: "rmb" },
    { id: "jiu", label: "JIU on-call (through SIB)", contact: "jiu", note: "Not on the SH-J-431. Required by the JIU on-call notice: ask SIB for the JIU on-call." }
  ],
  written: [
    { id: "chiefmemo", label: "Division Chief memo with brief synopsis (SH-AD-32A)", email: "Custody Div All Chief’s Memos", note: "Homicide writes the Inmate Death Notification Memo when they respond; the unit writes it when they don’t or when Homicide directs." },
    { id: "431", label: "Watch Commander In-Custody Death Reporting Form (SH-J-431) to CCSB", email: "CCSB – Death Review Team (ccsbdeathrevteam@lasd.org)" },
    { id: "iabform", label: "IAB Mandatory Notification Form (if applicable)", email: "IAB Mandatory Notification" },
    { id: "invemp", label: "Inmate Death – Involved Employee Form (CCSB)", email: "ccsbdeathrevteam@lasd.org", note: "Every employee involved: discovery, assessment, first aid, CPR, AED, breaths, Narcan. Use the Involved Staff tab." }
  ],

  // Homicide call sheet (Bulletin 2021-11)
  homicide: [
    { id: "force90", q: "Any uses of force with custody personnel within the last 90 days" },
    { id: "fights90", q: "Any physical altercations involving the inmate within the last 90 days" },
    { id: "days", q: "Number of days in custody and arrest charge" },
    { id: "foul", q: "Any indications of foul play, misconduct, or suspicious circumstances" },
    { id: "time", q: "Time pronounced deceased, or time transported to the local hospital" },
    { id: "scene", q: "Is the scene being held by custody personnel?" },
    { id: "medhx", q: "Any available medical history" },
    { id: "expert", q: "Any circumstances that would require investigative expertise or a Homicide detective response" }
  ],

  // SH-J-431 fields
  f431: [
    { sec: "Inmate" },
    { id: "last", l: "Last name" }, { id: "first", l: "First name" }, { id: "middle", l: "Middle" },
    { id: "bkg", l: "Booking #" }, { id: "dob", l: "Date of birth", t: "date" }, { id: "sex", l: "Sex" }, { id: "race", l: "Race" },
    { sec: "Death" },
    { id: "tod", l: "Date and time of death", t: "datetime-local", key: true }, { id: "pronby", l: "Pronounced dead by" },
    { id: "loc", l: "Location of death", t: "select", o: ["", "Booking", "Housing Area", "Common Area", "Holding Area", "Medical Area", "Mental Health Area", "Other"] },
    { id: "locother", l: "Location detail / Other" },
    { id: "fac", l: "Facility of death", t: "select", o: ["", "Station Jail", "Custody Facility", "Local Hospital", "State Hospital", "Court Lock-up", "Other"] },
    { id: "facname", l: "Facility name" },
    { id: "t15", l: "Title 15 safety checks", t: "select", o: ["", "15 Minutes", "30 Minutes", "60 Minutes"] },
    { sec: "Custody" },
    { id: "charge", l: "Charge" }, { id: "arrest", l: "Arrest date", t: "date" }, { id: "agency", l: "Arrest agency" },
    { id: "arrived", l: "Arrived in LASD custody", t: "date" }, { id: "days", l: "Days in LASD custody", calc: true },
    { id: "urn", l: "URN #" }, { id: "ref", l: "Ref #" }, { id: "cii", l: "CII #" },
    { id: "cstatus", l: "Custody status" }, { id: "sstatus", l: "Sentence status" }, { id: "seclevel", l: "Security level" }, { id: "kstatus", l: "K-status" },
    { id: "court", l: "Next court date", t: "date" }, { id: "release", l: "Release date", t: "date" },
    { sec: "Personnel" },
    { id: "wc", l: "Handling W/C" }, { id: "sgt", l: "Handling Sgt" }, { id: "detectives", l: "Homicide detectives" }, { id: "coroner", l: "Coroner case #" },
    { sec: "Synopsis" },
    { id: "synopsis", l: "Brief synopsis of the incident", t: "textarea", note: "All causes of death are determined by the Medical Examiner-Coroner. Do not include cause of death in the synopsis." },
    { id: "submitted", l: "Submitted by (name and title)" }, { id: "unitphone", l: "Unit / telephone" }
  ],

  // Inmate Death Book (facility list), in TOC order. b: also required by Bulletin 2021-11 but not on the facility list
  book: [
    { g: "Forms and memos", items: [
      "Custody Support Services In-Custody Reporting Form – Inmate Info Sheet (SH-J-430)",
      "Watch Commander’s In-Custody Death Reporting Form – Inmate Information (SH-J-431)",
      "Chief’s Memo",
      "SH-R-49 and any supplemental reports (as determined by Homicide Bureau). Not to be deferred",
      "Supplemental Reports (SH-R-77) — may not be deferred|b",
      "Inmate Injury/Illness Report (SH-J-212), if the inmate had a physical/visible injury needing treatment or was sent to an outside facility",
      "Internal Affairs Bureau – Mandatory Notification Form",
      "Inmate Death – Involved Employee Form (to CCSB)"
    ]},
    { g: "Timeline", items: [
      "Timeline of Events (arrest date/time, agency, officers, and safety checks since the inmate was known to be alive)"
    ]},
    { g: "Inmate records", items: [
      "Request for Medical Information/Records — make sure records get sealed",
      "Inmate’s DMV information",
      "Arrest Report (when the inmate came into our custody)",
      "CCHRS",
      "RAPS",
      "LACRIS (with photo)",
      "Copy of Inmate Booking Jacket from IRC (tell investigators it’s a copy)",
      "Inmate History Log",
      "Inmate Information and AJIS screens (MC01, SI01, IC01, IC10, DA01)",
      "IC12 screen print-out|b",
      "Inmate movement print-out (DIMMS)|b"
    ]},
    { g: "Housing and safety checks", items: [
      "Time copy of In-Service",
      "Module List of Inmates (Purge, FC05 – inmate housing location)",
      "Module Row Safety Check Log",
      "Title 15 Safety Check print-out|b",
      "e-UDAL report|b"
    ]},
    { g: "Evidence and media", items: [
      "Video/pictures of scene and witness information/statements",
      "CCTV with timestamps: at least the four Title 15 checks before discovery (CCSB); facility practice is all angles, 8 hours of safety checks, including when the inmate was last seen alive. Include hand-held video",
      "Hand-held/custody radio traffic, with timestamps",
      "Major Incident Log (SH-R-620)"
    ]},
    { g: "Correspondence", items: [
      "Facility emails (PDC North emails)"
    ]}
  ],

  // TOC / tab divider order (facility book)
  tabs: [
    "Custody Support Services In-Custody Reporting Form – Inmate Info Sheet (SH-J-430)",
    "Watch Commander’s In-Custody Death Reporting Form – Inmate Information (SH-J-431)",
    "Chief’s Memo", "SH-R-49", "Inmate Injury Report", "Timeline of Events",
    "Request for Medical Information/Records (make sure records get sealed)",
    "DMV Information", "Arrest Report", "CCHRS", "RAPS", "LACRIS",
    "Inmate Booking Jacket from IRC", "Time Copy of In-Service", "Inmate History Log",
    "Inmate Information and AJIS screens (MC01, SI01, IC01, IC10, DA01)", "Module List of Inmates (Purge) (FC05 – inmate housing location)",
    "Module Row Safety Check Log", "Video/Pictures of Scene and Witness Information/Statements",
    "Major Incident Log", "PDC North Emails"
  ],

  // Step 7 — what happens next (awareness)
  next: [
    "<b>Next of kin:</b> Homicide Bureau is responsible (MPP 5-09/090.00). Juveniles: CCSB notifies the DMH Family Assistance Advocate and the court of jurisdiction.",
    "<b>CCSB:</b> notifies the OIG immediately; sends the CCSB In-Custody Death Reporting Form to the DOJ, ACLU, OIG, County Counsel, RMB, and Jail Mental Health within <b>48 hours</b>.",
    "<b>Executive Inmate Death Reviews</b> within <b>2, 7, and 30 working days</b> (Level I, II, or III).",
    "<b>Unit commander:</b> written response on corrective or preventive action within <b>30 days</b> of receiving the review.",
    "<b>Suicides:</b> CHS Clinical Mortality Review and a Psychological Autopsy; final report within six months."
  ]
};

/* Exact policy text for the Inmate Death card */
Object.assign(POLICY, {
"death-cdm-wc": { exact: true, src: "CDM 4-10/050.00 Inmate Death – Reporting and Review Process (printed 10/8/2025; revised 12/14/2021; last reviewed 4/1/2024) — Unit Watch Commander Responsibilities", url: "https://pars.lasd.org/Viewer/Manuals/14249/Content/19111", html: `
<p><b>Telephonic Notifications</b></p>
<p>In the event of an inmate/prisoner death in a Los Angeles County jail, the watch commander of the unit, at the time of the inmate death, shall be responsible for making a telephonic notification of the death and all pertinent information, as soon as possible, to the following:</p>
<ul><li>Concerned Custody Services Division Chief(s);</li><li>Area Commander;</li><li>Unit Commander;</li><li>Homicide Bureau;</li><li>Internal Affairs Bureau (IAB);</li><li>Inmate Reception Center (IRC) Watch Deputy;</li><li>Sheriff’s Information Bureau (SIB) - Operations Center;</li><li>Sheriff's Medical Command Center, Twin Towers Correctional Facility;</li><li>Risk Management Bureau - Civil Litigation Unit;</li><li>Custody Compliance and Sustainability Bureau (CCSB) or the on-call supervisor/manager (after hours.)</li></ul>
<p>The following pertinent information shall be included:</p>
<ul><li>Name of the deceased;</li><li>Race;</li><li>Gender;</li><li>Age and date of birth;</li><li>Booking number;</li><li>Arrest charge(s);</li><li>Uniform Report Number (URN) assigned to the inmate death complaint report;</li><li>Custody reference number;</li><li>Facility or location where the death occurred;</li><li>Time pronounced dead;</li><li>Pronounced dead by;</li><li>Any use of force;</li><li>Title15 safety check intervals;</li><li>Printout of the housing location inmate roster (FC05 screen) of from the Automated Justice Information System (AJIS);</li><li>AJIS printouts related to inmate information (including SI01, SI03, MC01, MC07, IC10, IC12, DA01);</li><li>Any unusual circumstances;</li><li>A brief synopsis of the incident.</li></ul>
<p><b>Written Notifications</b></p>
<p>A Chief's Memorandum will be written by the responsible unit when Homicide Bureau does not respond to an inmate death. Additionally, when directed by Homicide Bureau, the responsible unit will also complete a Chief's Memorandum (SH-AD-32A). In all other circumstances, Homicide Bureau will be responsible for completing the Inmate Death Notification Memorandum.</p>
<p>In addition to making the above telephonic notifications, the concerned watch commander shall promptly prepare and send, by electronic mail, the following written documents concerning the inmate death:</p>
<ul><li>a memorandum to the concerned Custody Services Division Chief(s) on an Office Correspondence form (SH-AD-32A), with a brief statement of facts;</li><li>a Watch Commander's In-Custody Death Reporting Form (SH-J-431), to Custody Compliance and Sustainability Bureau - Death Review Team at ccsbdeathrevteam@lasd.org;</li><li>an Internal Affairs Bureau – Mandatory Notification Form to the IAB email group, “IAB Mandatory Notification,” if applicable.</li></ul>
<p>All other reporting procedures pursuant to the MPP section 4-19/010.00, "Person Dead," Custody Division Manual section 4-07/010.00, “Notification and Reporting of Significant Incidents,” and “Significant Incident Notification Matrix” shall apply.</p>
<p><b>Notifications for Minor (Juvenile) In-Custody Deaths</b></p>
<p>It is the responsibility of the shift watch commander of the concerned facility to notify the CCSB captain, or their designee, in the event of a death of a minor in a Custody Services Division jail facility, Court Services Division lock-up, or other facility where the minor is under the supervision of custody personnel, and where a representative from Homicide Bureau does not respond.</p>` },

"death-bulletin": { exact: true, src: "Custody Operations Informational Bulletin 2021-11, Inmate/Prisoner Death Reporting and Documentation (revised 12/14/2021)", html: `
<p>In the event of an inmate/prisoner death, the on-duty watch commanders shall adhere to all telephonic and written notification policies delineated in Custody Division Manual (CDM) section 4-10/050.00, “Inmate Death - Reporting and Review Process.”</p>
<p>In addition, the watch commanders, or their designee, should prepare and have available, three (3) copies of the required inmate death documentation packet for responding units, which contain the following documents:</p>
<ul><li>Watch Commander’s In-Custody Death Reporting Form - Inmate Information (SH-J-431) (located in LASD Electronic Forms [e-Forms])</li><li>Chief’s Memorandum (to be completed by Homicide Bureau, if responding)</li><li>Incident Report (SH-R-49) and Supplemental Reports (SH-R-77) (may not be deferred)</li><li>Inmate Injury/Illness Report (SH-J-212), if applicable</li><li>Automated Justice Information System (AJIS) printout of housing location inmate roster (FC05 screen)</li><li>Copy of In-Service (time stamped copy)</li><li>Inmate Information, AJIS screen print-outs (MC01, SI01, IC01, IC12)</li><li>Inmate booking jacket from the Inmate Reception Center (IRC) (the watch commander should call the IRC watch commander and advise of the inmate death)</li><li>Title 15 Safety Check print-out</li><li>Electronic-Uniform Daily Activity Log (e-UDAL) report</li><li>Los Angeles County Regional Identification System (LACRIS) print-out with photo of inmate</li><li>Inmate movement printout (Defendant Inmate Movement Management System [DIMMS])</li><li>CCTV and hand-held video recording of incident</li><li>Consolidated Criminal History Report System (CCHRS) printout</li></ul>
<p>When making notification of death to Homicide Bureau, watch commanders should provide the following information:</p>
<ul><li>Any uses of force with custody personnel within the last 90 days</li><li>Any physical altercations involving the inmate within the last 90 days</li><li>Number of days in-custody and arrest charge</li><li>Any indications of foul play, misconduct, or suspicious circumstances</li><li>Time pronounced deceased or time transported to local hospital</li><li>Is the scene being held by custody personnel?</li><li>Any available medical history</li><li>Any circumstances that would require investigative expertise or Homicide detective response</li></ul>
<p>Any questions concerning the contents of this bulletin can be directed to the Custody Compliance and Sustainability Bureau (CCSB) Death Review Team, at ccsbdeathrevteam@lasd.org, or (213) 893-6755.</p>
<p class="src2">CCSB’s Inmate Death Documentation sheet (04/02/2025) also calls for three packets: Homicide Bureau, CCSB, and Facility Operations; any others at the Homicide detective’s discretion. The facility Inmate Death Book practice is 8 copies of each section.</p>` },

"death-cdm-next": { exact: true, src: "CDM 4-10/050.00 — CCSB, review, and unit commander responsibilities (excerpts)", url: "https://pars.lasd.org/Viewer/Manuals/14249/Content/19111", html: `
<p>Upon notification of an inmate death, the CCSB captain, or their designee, shall make an immediate notification to the Office of the Inspector General (OIG). The CCSB captain, or their designee, shall schedule a review which includes the following personnel: the unit commander of CCSB/Access to Care Bureau (ACB), the Director of Correctional Health Services (CHS) or their designee within two working days of the occurrence.</p>
<p>A copy of the death review shall be forwarded to the concerned unit commander for review and response, which shall be reported back to the Area Commander and Division Chief within thirty (30) days on any corrective or preventive action taken.</p>
<p>Within forty eight (48) hours following an inmate death, CCSB shall send a facsimile and/or email of the completed/approved form to the concerned Custody Services Division Chief(s) and the following entities: United States Department of Justice (all concerned offices); California State Department of Justice; American Civil Liberties Union (ACLU); Office of Inspector General (OIG); Office of County Counsel; Risk Management Bureau; Jail Mental Health Services; Board of State and Community Corrections (BSCC) (when applicable).</p>
<p>CCSB shall conduct a death review within seven (7) working days and again within thirty (30) working days, excluding weekends and holidays, after an inmate’s death to share additional findings and discuss the status of any corrective or preventive actions taken since the previous review.</p>
<p>Level III Reviews shall be conducted for all inmate deaths that occur at the hands of a deputy or other custody personnel, or as designated by the concerned Custody Services Division Chief(s).</p>
<p>A final written report shall be prepared within six months for Executive Inmate Death Reviews concerning an apparent or suspected suicide.</p>` },

"death-medical": { exact: false, src: "CDM 5-03/060.00 Response to Inmate Medical Emergencies; 5-03/060.15 Nasal Spray Administration", url: "https://pars.lasd.org/Viewer/Manuals/14249/Content/21638", html: `
<p>Notify the clinic and/or Main Control by radio with the nature of the emergency and location, request medical personnel and an AED. Ensure sufficient personnel before entering. CPR for an inmate who is not breathing and has no pulse, continued until the inmate is breathing or healthcare staff or other medical responders take over. Use PPE when feasible. No medical diagnosis. Administer Narcan nasal spray when the inmate is unresponsive.</p>` }
});
