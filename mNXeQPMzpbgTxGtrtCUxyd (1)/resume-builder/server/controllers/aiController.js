import Resume from "../models/Resume.js";

/* ----------------------------- helpers ----------------------------- */
const L = (txt = "") =>
  String(txt).replace(/\t/g, "  ").split(/\r?\n/).map((l) => l.trimEnd());

const HEADING_WORDS =
  /(summary|objective|profile|skills|technical skills|education|experience|work experience|employment|projects|personal projects|certifications|achievements|awards|accomplishments|training|core skills|technical skills|programming languages|tools and technologies|soft skills|interests)/i;

const isHeading = (s = "") => {
  if (!s) return false;
  const t = s.trim();
  return /^[A-Z0-9 ()/&\-]{3,}$/.test(t) || /:$/.test(t) || HEADING_WORDS.test(t) || /^[A-Z][A-Z\s]+$/.test(t);
};

const splitSections = (text = "") => {
  const ls = L(text);
  const heads = [];
  for (let i = 0; i < ls.length; i++) if (isHeading(ls[i])) heads.push(i);
  if (!heads.length) return [{ title: "Body", content: text }];

  const out = [];
  for (let i = 0; i < heads.length; i++) {
    const start = heads[i];
    const end = i + 1 < heads.length ? heads[i + 1] : ls.length;
    out.push({
      title: ls[start].replace(/:$/, "").trim(),
      content: ls.slice(start + 1, end).join("\n").trim(),
    });
  }
  return out;
};

const firstPara = (text = "", n = 6) => {
  const lines = L(text).filter(Boolean);
  return lines.slice(0, n).join(" ");
};

const pick = (re, text) => (text.match(re) || [null])[0] || "";

const extractContact = (text = "") => {
  const lines = L(text);
  const top = lines.slice(0, 14).join(" ");
  
  // Extract name (usually the first line or first few words)
  const nameMatch = lines[0]?.match(/^([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,3})/);
  const name = nameMatch ? nameMatch[1] : "";
  
  // Extract profession/title (usually on second line or after name)
  const professionMatch = lines.slice(0, 3).join(" ").match(/(?:Software Engineer|Developer|Manager|Designer|Analyst|Consultant|Student|Engineer|Specialist|Coordinator|Director|Lead|Senior|Junior|Full Stack|Frontend|Backend|Data Scientist|Product Manager|UX|UI|DevOps|QA|Test|Marketing|Sales|HR|Finance|Operations|Administrator|Technician|Architect|Researcher|Professor|Teacher|Instructor|Trainer|Writer|Editor|Artist|Photographer|Videographer|Content Creator|Social Media|Digital Marketing|SEO|SEM|PPC|Analytics|Business|Strategy|Project|Program|Product|Technical|Creative|Graphic|Web|Mobile|Desktop|Game|AI|ML|Data|Database|System|Network|Security|Cloud|Computer Science|Engineering|Science|Technology|Information Technology|IT|Computer Engineering|Software Development|Web Development|Mobile Development|Game Development|Data Science|Machine Learning|Artificial Intelligence|Cybersecurity|Network Administration|System Administration|Database Administration|Quality Assurance|Testing|DevOps|Cloud Computing|AWS|Azure|Google Cloud|Microsoft|Oracle|SAP|Salesforce|Adobe|Photoshop|Illustrator|InDesign|Figma|Sketch|Canva|WordPress|Drupal|Magento|Shopify|WooCommerce|React|Angular|Vue|Node|Python|Java|JavaScript|TypeScript|PHP|Ruby|Go|Rust|Swift|Kotlin|C#|C\+\+|HTML|CSS|SQL|NoSQL|MongoDB|MySQL|PostgreSQL|Redis|Elasticsearch|Docker|Kubernetes|Jenkins|Git|GitHub|GitLab|Bitbucket|Jira|Confluence|Slack|Trello|Asana|Notion|Monday|Airtable|Zapier|HubSpot|Mailchimp|Salesforce|Pipedrive|Zoho|Freshworks|Intercom|Zendesk|Calendly|Zoom|Teams|Skype|Discord|Telegram|WhatsApp|Instagram|Facebook|Twitter|LinkedIn|YouTube|TikTok|Pinterest|Snapchat|Reddit|Medium|Substack|Ghost|Squarespace|Wix|Webflow|Framer|Bubble)/i);
  const profession = professionMatch ? professionMatch[0] : "";
  
  return {
    name,
    profession,
    email: pick(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, text),
    phone: pick(/(\+?\d[\d .\-]{8,}\d)/, text),
    linkedin: pick(/https?:\/\/(www\.)?linkedin\.com\/[^\s)]+/i, text),
    github: pick(/https?:\/\/(www\.)?github\.com\/[^\s)]+/i, text),
    website: pick(/https?:\/\/(www\.)?[^\s)]+\.[a-z]{2,}/i, text),
    address:
      pick(/\b([A-Z][a-zA-Z]+(?:[ ,][A-Z][a-zA-Z]+){0,2}),?\s*(IN|India|US|USA|United States|UK|United Kingdom)?\b/, top) ||
      "",
  };
};

const KNOWN_SKILLS = [
  "java","python","javascript","typescript","react","react.js","next","node","node.js","express",
  "spring","spring boot","mongodb","mysql","postgresql","sql","redis","html","css","tailwind",
  "bootstrap","docker","kubernetes","aws","azure","gcp","git","github","jenkins","ci/cd"
];

const extractSkills = (text, secs) => {
  const s = secs.find((x) => /skills/i.test(x.title));
  const bag = new Set();
  if (s?.content) {
    s.content.split(/[\n•·\u2022,|;]/).forEach((r) => {
      const k = r.trim().toLowerCase().replace(".js", "");
      if (k && k.length > 1) bag.add(k);
    });
  }
  const hay = text.toLowerCase();
  KNOWN_SKILLS.forEach((k) => {
    if (hay.includes(k)) bag.add(k.replace(".js", ""));
  });
  return Array.from(bag).sort();
};

const chunkBlocks = (content = "") =>
  content
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((blk) => {
      const ls = L(blk).filter(Boolean);
      return { title: (ls[0] || "").replace(/^[-•\u2022]\s*/, ""), points: ls.slice(1).map((x) => x.replace(/^[-•\u2022]\s*/, "")) };
    });

const dateFrom = (str = "") => {
  const years = str.match(/\b(20\d{2}|19\d{2})\b/g) || [];
  if (years.length === 1) return years[0];
  if (years.length > 1) return `${years[0]} – ${years[1]}`;
  // look for “Present”
  if (/present/i.test(str)) return str.match(/\b(20\d{2}|19\d{2})\b/i)?.[0] + " – Present";
  return "";
};

/* --------------------------- template mappers --------------------------- */

function mapEducation(secs) {
  const s = secs.find((x) => /education/i.test(x.title));
  if (!s) return [];
  return chunkBlocks(s.content).map((b) => {
    // Try to extract institution from the content
    const content = [b.title, ...b.points].join(" ");
    const institutionMatch = content.match(/(?:at|from|in)\s+([^,|–-]+)/i);
    const institution = institutionMatch ? institutionMatch[1].trim() : "";
    
    return {
      title: b.title,                                // Degree / Program
      subTitle: institution,                         // Institute
      date: dateFrom(content),
      description: b.points,
    };
  });
}

function mapExperience(secs) {
  const s = secs.find((x) => /experience|employment|work experience/i.test(x.title));
  if (!s) return [];
  return chunkBlocks(s.content).map((b) => {
    const content = [b.title, ...b.points].join(" ");
    
    // Try multiple patterns to extract company
    let company = "";
    let position = b.title;
    
    // Pattern 1: "Position at Company"
    const atMatch = b.title.match(/ at ([^,|–-]+)/i);
    if (atMatch) {
      company = atMatch[1].trim();
      position = b.title.replace(/ at [^,|–-]+/i, "").trim();
    } else {
      // Pattern 2: "Company | Position" or "Company - Position"
      const pipeMatch = b.title.match(/^([^|–-]+)[|–-]\s*(.+)$/i);
      if (pipeMatch) {
        company = pipeMatch[1].trim();
        position = pipeMatch[2].trim();
      } else {
        // Pattern 3: Look for company in the content
        const companyMatch = content.match(/(?:at|@)\s+([A-Za-z\s&]+?)(?:\s|,|$)/i);
        if (companyMatch) {
          company = companyMatch[1].trim();
        }
      }
    }
    
    return {
      title: position || b.title,                   // Role
      subTitle: company,                            // Company
      date: dateFrom(content),
      description: b.points,
    };
  });
}

function mapProjects(secs) {
  const s = secs.find((x) => /projects/i.test(x.title));
  if (!s) return [];
  return chunkBlocks(s.content).map((b) => {
    const content = b.points.join(" ");
    
    // Try to extract technology stack or type from description
    const techMatch = content.match(/(?:using|built with|technologies?|tech stack|stack):?\s*([^.]+)/i);
    const techStack = techMatch ? techMatch[1].trim() : "";
    
    return {
      title: b.title,
      subTitle: techStack,                          // tech/tagline
      date: "",
      description: b.points,
      link: (content.match(/https?:\/\/[^\s)]+/i) || [null])[0] || "",
    };
  });
}

function mapCerts(secs) {
  const s = secs.find((x) => /certifications|training/i.test(x.title));
  if (!s) return [];
  return L(s.content)
    .filter(Boolean)
    .map((l) => ({
      title: l.replace(/^[-•\u2022]\s*/, ""),
      subTitle: "",
      date: dateFrom(l),
    }));
}

function mapAchievements(secs) {
  const s = secs.find((x) => /achievements|awards|accomplishments/i.test(x.title));
  if (!s) return [];
  return L(s.content)
    .filter(Boolean)
    .map((l) => ({ title: l.replace(/^[-•\u2022]\s*/, "") }));
}

/* ------------------------------- upload -------------------------------- */

export const uploadResume = async (req, res) => {
  try {
    const title = (req.body?.title || "Uploaded resume").trim();
    const resumeText = (req.body?.resumeText || "").trim();

    if (!resumeText) {
      return res.status(400).json({ message: "No resume text received" });
    }

    const sections = splitSections(resumeText);
    const contact = extractContact(resumeText);
    const summarySection = sections.find((s) => /summary|objective|profile/i.test(s.title));
    const summary = summarySection 
      ? firstPara(summarySection.content, 6)
      : "";
    const skills = extractSkills(resumeText, sections);
    
    // Debug logging
    console.log("Parsed sections:", sections.map(s => s.title));
    console.log("Summary section found:", !!summarySection);
    console.log("Summary content:", summary);

    // Map to template-friendly sections
    const educationItems   = mapEducation(sections);
    const experienceItems  = mapExperience(sections);
    const projectItems     = mapProjects(sections);
    const certItems        = mapCerts(sections);
    const achievementItems = mapAchievements(sections);

    // Sections object your templates can render directly
    const templSections = {
      education:     { id: "education",     name: "Education",     items: educationItems },
      experience:    { id: "experience",    name: "Experience",    items: experienceItems },
      projects:      { id: "projects",      name: "Projects",      items: projectItems },
      certifications:{ id: "certifications",name: "Certifications",items: certItems },
      achievements:  { id: "achievements",  name: "Achievements",  items: achievementItems },
    };

    // Optional: keep a simple array form for older views (doesn’t break anything)
    const sectionsArray = Object.values(templSections)
      .filter((s) => s.items.length)
      .map((s) => ({
        title: s.name,
        points: s.items.map((it) => [it.title, it.subTitle, it.date, ...(it.description || [])].filter(Boolean).join(" — ")),
      }));

    const resumeDoc = await Resume.create({
      userId: req.userId,
      title,
      personal_info: {
        full_name: contact.name || "",
        profession: contact.profession || "",
        email: contact.email,
        phone: contact.phone,
        linkedin: contact.linkedin,
        github: contact.github,
        location: contact.address,
        website: contact.website || "",
      },
      professional_summary: summary,
      skills,
      // Map sections to template-expected format
      experience: experienceItems.map(item => ({
        position: item.title,
        company: item.subTitle,
        start_date: item.date,
        end_date: "",
        description: Array.isArray(item.description) ? item.description.join('\n') : item.description,
        is_current: false,
      })),
      education: educationItems.map(item => ({
        institution: item.subTitle,
        degree: item.title,
        field: "",
        graduation_date: item.date,
        gpa: "",
      })),
      project: projectItems.map(item => ({
        name: item.title,
        type: item.subTitle || "",
        description: Array.isArray(item.description) ? item.description.join('\n') : item.description,
      })),
      // Keep sections for backward compatibility
      sections: templSections,
      sections_array: sectionsArray,
    });

    res.json({ message: "Resume saved", resumeId: resumeDoc._id });
  } catch (err) {
    console.error("uploadResume error:", err);
    res.status(500).json({ message: "Failed to parse and save resume" });
  }
};
