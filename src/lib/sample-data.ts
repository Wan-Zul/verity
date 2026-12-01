import { Profile, Application, CVVersion, GapItem } from "./types";

// Realistic sample data: a Malaysian final-year student, matching the SPEC §2 persona.
// Used for the public demo mode and to keep every screen populated.

export const sampleProfile: Profile = {
  name: "Nurul Iman binti Ahmad",
  headline: "Final-year Computer Science student (Software Engineering)",
  summary:
    "Final-year Computer Science student at Universiti Malaya with two internships in backend development. Built and maintained production web services used by 4,000+ students, and led a 6-person team in a national hackathon.",
  email: "nurul.iman@example.edu.my",
  phone: "+60 12-345 6789",
  location: "Kuala Lumpur, Malaysia",
  experience: [
    {
      id: 1,
      type: "work",
      title: "Backend Developer Intern",
      org: "FinTech Solutions Sdn Bhd",
      start: "Jun 2025",
      end: "Aug 2025",
      description: "10-week industrial internship on the payments platform team.",
      bullets: [
        "Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily",
        "Wrote 96 integration tests with pytest, raising the service's pipeline pass rate from 78% to 99%",
        "Fixed a race condition in the webhook queue that had dropped 2% of payment events in production",
      ],
      skills: ["Node.js", "PostgreSQL", "REST APIs", "pytest", "Docker", "Git"],
    },
    {
      id: 2,
      type: "work",
      title: "Software Developer Intern",
      org: "Koperasi Digital Malaysia",
      start: "Dec 2024",
      end: "Feb 2025",
      description: "Internship on the member-services portal.",
      bullets: [
        "Developed a loan-status lookup page used by 4,000+ cooperative members, replacing weekly email reports",
        "Migrated 23 legacy PHP scripts to a Laravel queue, removing an overnight cron bottleneck",
      ],
      skills: ["Laravel", "PHP", "MySQL", "Redis", "HTML/CSS"],
    },
    {
      id: 3,
      type: "project",
      title: "Team Lead, KakiJalan",
      org: "National Hackathon 2025 (MDEC)",
      start: "Mar 2025",
      end: "Mar 2025",
      description:
        "Campus navigation PWA for new students; top-10 finalist out of 84 teams.",
      bullets: [
        "Led a 6-person team through a 48-hour build, splitting work across frontend, backend and testing tracks",
        "Designed the offline-first route cache with service workers, tested on 5 low-end Android phones",
      ],
      skills: ["React", "TypeScript", "PWA", "Service Workers", "Figma", "Team leadership"],
    },
    {
      id: 4,
      type: "society",
      title: "Peer Tutor",
      org: "UM Programming Club",
      start: "Sep 2024",
      end: "Present",
      description: "Weekly tutoring for first-year data structures students.",
      bullets: [
        "Tutored 30+ first-year students weekly in Java and data structures; 87% of regular attendees passed with credit",
        "Wrote the club's 40-page problem set booklet now used across 3 semesters",
      ],
      skills: ["Java", "Teaching", "Technical writing"],
    },
    {
      id: 5,
      type: "education",
      title: "BSc Computer Science (Software Engineering)",
      org: "Universiti Malaya",
      start: "Sep 2022",
      end: "Expected Jun 2027",
      description: "CGPA 3.78/4.00. Dean's List 4 semesters.",
      bullets: [
        "Coursework: distributed systems, database design, software testing, HCI",
        "Final-year project: automated CV gap analysis tool (in progress)",
      ],
      skills: ["Distributed systems", "Database design", "Software testing", "HCI"],
    },
  ],
};

export const sampleJobAd = `Backend Engineer (Graduate Programme) — PayNex Sdn Bhd, Kuala Lumpur (Hybrid)

About the role
We are hiring graduate backend engineers to join our payments platform team. You will design, build and operate services that process over 2 million transactions per month.

What we look for
- A degree in Computer Science or equivalent (fresh graduates welcome)
- Solid understanding of REST API design and backend development in Node.js or Python
- Experience with relational databases, especially PostgreSQL
- Comfortable writing tests and working in a CI/CD environment
- Some exposure to Docker and containerised deployment
- Familiarity with message queues such as RabbitMQ or Kafka
- Strong communication skills in English; BM is a plus
- Interest in the payments or fintech domain

Details
Salary: RM 4,200–5,000. Apply by 15 December 2026. Two interview rounds plus a technical assessment.
`;

export const sampleJobExtracted = {
  company: "PayNex Sdn Bhd",
  role: "Backend Engineer (Graduate Programme)",
  location: "Kuala Lumpur (Hybrid)",
  deadline: "2026-12-15",
  requirements: [
    "A degree in Computer Science or equivalent",
    "REST API design and backend development in Node.js or Python",
    "Experience with relational databases, especially PostgreSQL",
    "Comfortable writing tests and working in a CI/CD environment",
    "Some exposure to Docker and containerised deployment",
    "Familiarity with message queues such as RabbitMQ or Kafka",
    "Strong communication skills in English; BM is a plus",
    "Interest in the payments or fintech domain",
  ],
};

export const sampleGapPanel: GapItem[] = [
  {
    requirement: "A degree in Computer Science or equivalent",
    status: "matched",
    sourceItemIds: [5],
  },
  {
    requirement: "REST API design and backend development in Node.js or Python",
    status: "matched",
    sourceItemIds: [1],
  },
  {
    requirement: "Experience with relational databases, especially PostgreSQL",
    status: "matched",
    sourceItemIds: [1],
  },
  {
    requirement: "Comfortable writing tests and working in a CI/CD environment",
    status: "rephrased",
    sourceItemIds: [1],
  },
  {
    requirement: "Some exposure to Docker and containerised deployment",
    status: "matched",
    sourceItemIds: [1],
  },
  {
    requirement: "Familiarity with message queues such as RabbitMQ or Kafka",
    status: "missing",
    sourceItemIds: [],
  },
  {
    requirement: "Strong communication skills in English; BM is a plus",
    status: "matched",
    sourceItemIds: [4],
  },
  {
    requirement: "Interest in the payments or fintech domain",
    status: "rephrased",
    sourceItemIds: [1],
  },
];

export const sampleCVVersion: CVVersion = {
  id: "cv-demo-001",
  jobCompany: "PayNex Sdn Bhd",
  jobRole: "Backend Engineer (Graduate Programme)",
  headline: "Final-year Computer Science student with two payments-adjacent backend internships",
  summary:
    "Final-year Computer Science student at Universiti Malaya. Built and tested production Node.js services on a fintech payments platform, including 14 REST endpoints and a webhook pipeline handling payment events.",
  bullets: [
    {
      id: "b1",
      section: "experience",
      text: "Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily",
      sourceItemIds: [1],
    },
    {
      id: "b2",
      section: "experience",
      text: "Wrote 96 integration tests with pytest, raising the service's pipeline pass rate from 78% to 99%",
      sourceItemIds: [1],
    },
    {
      id: "b3",
      section: "experience",
      text: "Fixed a race condition in the webhook queue that had dropped 2% of payment events in production",
      sourceItemIds: [1],
    },
    {
      id: "b4",
      section: "experience",
      text: "Developed a loan-status lookup page used by 4,000+ cooperative members, replacing weekly email reports",
      sourceItemIds: [2],
    },
    {
      id: "b5",
      section: "experience",
      text: "Led a 6-person team through a 48-hour national hackathon build, splitting work across frontend, backend and testing tracks",
      sourceItemIds: [3],
    },
    {
      id: "b6",
      section: "experience",
      text: "Tutored 30+ first-year students weekly in Java and data structures; 87% of regular attendees passed with credit",
      sourceItemIds: [4],
    },
    {
      id: "b7",
      section: "education",
      text: "BSc Computer Science (Software Engineering), Universiti Malaya — CGPA 3.78/4.00, Dean's List 4 semesters",
      sourceItemIds: [5],
    },
  ],
  skills: [
    "Node.js",
    "PostgreSQL",
    "REST APIs",
    "pytest",
    "Docker",
    "Git",
    "Laravel",
    "MySQL",
    "Redis",
    "Java",
    "React",
    "TypeScript",
  ],
  createdAt: "2026-12-01T09:30:00Z",
};

export const sampleApplications: Application[] = [
  {
    id: 1,
    company: "PayNex Sdn Bhd",
    role: "Backend Engineer (Graduate Programme)",
    status: "Saved",
    deadline: "2026-12-15",
    appliedAt: null,
    followUpAt: null,
    cvVersionId: "cv-demo-001",
    notes: "Gap: message queues. Review RabbitMQ notes before applying.",
  },
  {
    id: 2,
    company: "Petronas Digital",
    role: "Graduate Data Engineer",
    status: "Applied",
    deadline: null,
    appliedAt: "2026-11-20",
    followUpAt: "2026-11-27",
    cvVersionId: "cv-pd-004",
    notes: "Applied via careers portal. Follow up if no reply by 27 Nov.",
  },
  {
    id: 3,
    company: "Grab",
    role: "Software Engineer Intern (Maps)",
    status: "Assessment",
    deadline: "2026-12-02",
    appliedAt: "2026-11-15",
    followUpAt: null,
    cvVersionId: "cv-grab-002",
    notes: "Online assessment due 2 Dec. Practise graph problems.",
  },
  {
    id: 4,
    company: "Maybank",
    role: "Graduate Programme — Technology",
    status: "Interview",
    deadline: "2026-12-04",
    appliedAt: "2026-11-08",
    followUpAt: null,
    cvVersionId: "cv-mbb-001",
    notes: "Panel interview 4 Dec, 2.30pm, Menara Maybank. Prepare STAR answers.",
  },
  {
    id: 5,
    company: "Shopee",
    role: "Backend Engineer (Associate)",
    status: "Rejected",
    deadline: null,
    appliedAt: "2026-10-30",
    followUpAt: null,
    cvVersionId: "cv-shp-003",
    notes: "Rejected after resume screen. No feedback given.",
  },
];
