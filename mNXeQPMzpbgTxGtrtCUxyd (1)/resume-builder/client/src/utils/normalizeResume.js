// Normalize any resume object to the legacy, template-friendly shape
// that your resume-analyzer1 templates expect.

// Heuristics cover both your new parser and common shapes I've seen in
// GreatStack/Resume-Builder style templates.

const clean = (x) => (typeof x === "string" ? x.trim() : "");
const toArr = (x) => (Array.isArray(x) ? x : x ? [x] : []);

// ---------- EDUCATION SHAPES WE HANDLE ----------
// new:   resume.sections.education.items: [{title, subTitle, date, description[]}]
// old-1: resume.educationList: [{ degree, institute, year, details[] }]
// old-2: resume.education:    [{ course, school, duration, bullets[] }]

// ---------- EXPERIENCE SHAPES WE HANDLE ----------
// new:   resume.sections.experience.items: [{ title, subTitle(company), date, description[] }]
// old-1: resume.workExperiences: [{ role, company, duration, details[] }]
// old-2: resume.experience:     [{ title, org, period, points[] }]

// ---------- PROJECTS / CERTS / ACHIEVEMENTS similar variants ----------

function itemFromObj(it, map) {
  // Map arbitrary keys to {title, subTitle, date, description[]}
  const title = clean(
    it[map.title] ??
      it.title ??
      it.degree ??
      it.course ??
      it.role ??
      it.name ??
      ""
  );
  const subTitle = clean(
    it[map.subTitle] ??
      it.subTitle ??
      it.company ??
      it.org ??
      it.institute ??
      it.school ??
      ""
  );
  const date = clean(
    it[map.date] ??
      it.date ??
      it.duration ??
      it.period ??
      it.year ??
      ""
  );
  const description = toArr(
    it[map.description] ??
      it.description ??
      it.details ??
      it.bullets ??
      it.points
  )
    .map(clean)
    .filter(Boolean);
  const link = clean(it.link || it.url || "");

  return { title, subTitle, date, description, link };
}

function ensureItemsArray(list, map = {}) {
  // list can be strings or objects
  return toArr(list).map((it) => {
    if (typeof it === "string") {
      return { title: clean(it), subTitle: "", date: "", description: [] };
    }
    return itemFromObj(it, map);
  });
}

function normalizeSection(objOrList, defaults, map = {}) {
  if (!objOrList) return { id: defaults.id, name: defaults.name, items: [] };

  // New shape: { id, name, items: [...] }
  if (objOrList.items) {
    return {
      id: objOrList.id || defaults.id,
      name: objOrList.name || defaults.name,
      items: ensureItemsArray(objOrList.items, map),
    };
  }

  // Old shape: array of objects/strings
  if (Array.isArray(objOrList)) {
    return {
      id: defaults.id,
      name: defaults.name,
      items: ensureItemsArray(objOrList, map),
    };
  }

  // Unknown -> empty
  return { id: defaults.id, name: defaults.name, items: [] };
}

export function normalizeResume(raw) {
  const r = raw || {};

  // ---------- personal_info ----------
  const pi = r.personal_info || r.personalInfo || r.profile || {};
  const personal_info = {
    name: clean(pi.name || pi.full_name || r.name || ""),
    full_name: clean(pi.full_name || pi.name || r.name || ""),
    profession: clean(pi.profession || pi.role || r.role || r.title || ""),
    summary: clean(pi.summary || r.summary || r.objective || ""),
    email: clean(pi.email || r.email || ""),
    phone: clean(pi.phone || r.phone || ""),
    address: clean(pi.address || pi.location || r.address || r.location || ""),
    location: clean(pi.location || pi.address || r.location || r.address || ""),
    linkedin: clean(pi.linkedin || r.linkedin || ""),
    github: clean(pi.github || r.github || ""),
    website: clean(pi.website || r.website || ""),
  };

  // ---------- skills ----------
  let skills = [];
  if (Array.isArray(r.skills)) skills = r.skills;
  else if (Array.isArray(r.Skills)) skills = r.Skills;
  else if (r.skillsText) skills = String(r.skillsText).split(/[,\n]/);
  skills = skills.map(clean).filter(Boolean);

  // ---------- sections (merge old + new) ----------
  const S = r.sections || r.section || {};

  const education =
    S.education ||
    r.education ||
    r.educationList ||
    r.Education ||
    [];

  const experience =
    S.experience ||
    r.experience ||
    r.workExperiences ||
    r.Experience ||
    [];

  const projects =
    S.projects ||
    r.projects ||
    r.projectsList ||
    r.Projects ||
    [];

  const certifications =
    S.certifications ||
    r.certifications ||
    r.certificationsList ||
    r.Certifications ||
    [];

  const achievements =
    S.achievements ||
    r.achievements ||
    r.awards ||
    r.Achievements ||
    [];

  const sections = {
    education: normalizeSection(
      education,
      { id: "education", name: "Education" },
      { title: "degree", subTitle: "institute", date: "year", description: "details" }
    ),
    experience: normalizeSection(
      experience,
      { id: "experience", name: "Experience" },
      { title: "role", subTitle: "company", date: "duration", description: "details" }
    ),
    projects: normalizeSection(
      projects,
      { id: "projects", name: "Projects" },
      { title: "title", subTitle: "stack", date: "duration", description: "details" }
    ),
    certifications: normalizeSection(
      certifications,
      { id: "certifications", name: "Certifications" },
      { title: "name", subTitle: "issuer", date: "date", description: "details" }
    ),
    achievements: normalizeSection(
      achievements,
      { id: "achievements", name: "Achievements" },
      { title: "title", subTitle: "org", date: "date", description: "details" }
    ),
  };

  // ---------- legacy sections_array (as used by some templates) ----------
  const sections_array = Object.values(sections).map((sec) => ({
    title: sec.name,
    points: (sec.items || []).map((it) =>
      [it.title, it.subTitle, it.date, ...(it.description || [])]
        .filter(Boolean)
        .join(" — ")
    ),
  }));

  return {
    ...r,
    personal_info,
    skills,
    sections,
    sections_array,
    // Map sections to template-expected format
    experience: sections.experience?.items?.map(item => ({
      position: item.title,
      company: item.subTitle,
      start_date: item.date,
      end_date: "",
      description: Array.isArray(item.description) ? item.description.join('\n') : item.description,
      is_current: false,
      // Fallback fields for templates
      title: item.title,
      subTitle: item.subTitle,
      date: item.date,
    })) || r.experience || [],
    education: sections.education?.items?.map(item => ({
      institution: item.subTitle,
      degree: item.title,
      field: "",
      graduation_date: item.date,
      gpa: "",
      // Fallback fields for templates
      title: item.title,
      subTitle: item.subTitle,
      date: item.date,
    })) || r.education || [],
    project: sections.projects?.items?.map(item => ({
      name: item.title,
      type: item.subTitle || "",
      description: Array.isArray(item.description) ? item.description.join('\n') : item.description,
      // Fallback fields for templates
      title: item.title,
      subTitle: item.subTitle,
      date: item.date,
    })) || r.project || [],
  };
}
