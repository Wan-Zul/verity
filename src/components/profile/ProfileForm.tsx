"use client";

import { useId } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Trash2 } from "lucide-react";
import { DraftItem, ItemType, ProfileDraft, emptyItem, newKey } from "@/lib/profile-model";

type Section = {
  id: string;
  title: string;
  hint: string;
  types: ItemType[];
  addType: ItemType;
  addLabel: string;
  labels: { title: string; org: string; period: string; titlePlaceholder: string; orgPlaceholder: string; periodPlaceholder: string };
  details: boolean;
};

const SECTIONS: Section[] = [
  {
    id: "work",
    title: "Work experience",
    hint: "Jobs, internships and part-time work.",
    types: ["work"],
    addType: "work",
    addLabel: "Add work experience",
    labels: {
      title: "Job title",
      org: "Company and place",
      period: "Dates",
      titlePlaceholder: "Engineering Intern",
      orgPlaceholder: "Agroz Group, Selangor",
      periodPlaceholder: "Aug 2025 - Oct 2025",
    },
    details: true,
  },
  {
    id: "education",
    title: "Education",
    hint: "Degrees and diplomas, newest first.",
    types: ["education"],
    addType: "education",
    addLabel: "Add education",
    labels: {
      title: "Qualification",
      org: "Institution and result",
      period: "Dates",
      titlePlaceholder: "Bachelor of Mechanical Engineering",
      orgPlaceholder: "Universiti Malaya · CGPA 3.40",
      periodPlaceholder: "Oct 2022 - Oct 2026",
    },
    details: true,
  },
  {
    id: "projects",
    title: "Projects",
    hint: "Final year project, coursework, competitions or personal builds.",
    types: ["project"],
    addType: "project",
    addLabel: "Add a project",
    labels: {
      title: "Project name",
      org: "Where or for what",
      period: "Year",
      titlePlaceholder: "Smart Irrigation System",
      orgPlaceholder: "Final Year Project, UniMAP",
      periodPlaceholder: "2026",
    },
    details: true,
  },
  {
    id: "certifications",
    title: "Certifications",
    hint: "Courses and certificates you completed.",
    types: ["certification"],
    addType: "certification",
    addLabel: "Add a certification",
    labels: {
      title: "Certificate",
      org: "Issued by",
      period: "Year",
      titlePlaceholder: "Semiconductor Program with on-the-job training",
      orgPlaceholder: "K-Youth",
      periodPlaceholder: "2025",
    },
    details: false,
  },
  {
    id: "awards",
    title: "Awards and leadership",
    hint: "Prizes, Dean's list, clubs and committees.",
    types: ["award", "society", "volunteer"],
    addType: "award",
    addLabel: "Add an award or role",
    labels: {
      title: "Award or role",
      org: "Event or organisation",
      period: "Year",
      titlePlaceholder: "1st Place, Poster Competition",
      orgPlaceholder: "ARC2026",
      periodPlaceholder: "2026",
    },
    details: false,
  },
];

const cardMotion = {
  initial: { opacity: 0, y: -8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const } },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.14, ease: "easeIn" as const } },
};

export function Field({
  label,
  hint,
  children,
  id,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Name, headline and contact fields. */
export function HeaderFields({ draft, onChange }: { draft: ProfileDraft; onChange: (d: ProfileDraft) => void }) {
  const id = useId();
  const set = (k: "name" | "headline" | "email" | "phone" | "location") => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...draft, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={`${id}-name`} label="Full name">
        <input id={`${id}-name`} className="field-input" autoComplete="name" value={draft.name} onChange={set("name")} />
      </Field>
      <Field id={`${id}-headline`} label="Job title you're aiming for">
        <input
          id={`${id}-headline`}
          className="field-input"
          placeholder="Process Engineer (Fresh Graduate)"
          value={draft.headline}
          onChange={set("headline")}
        />
      </Field>
      <Field id={`${id}-email`} label="Email">
        <input
          id={`${id}-email`}
          type="email"
          className="field-input"
          autoComplete="email"
          spellCheck={false}
          value={draft.email}
          onChange={set("email")}
        />
      </Field>
      <Field id={`${id}-phone`} label="Phone">
        <input id={`${id}-phone`} type="tel" className="field-input" autoComplete="tel" placeholder="+60 12-345 6789" value={draft.phone} onChange={set("phone")} />
      </Field>
      <Field id={`${id}-location`} label="Location" hint="City and state, and where you can relocate to.">
        <input
          id={`${id}-location`}
          className="field-input"
          autoComplete="address-level2"
          placeholder="Temerloh, Pahang · Ready to relocate to Penang"
          value={draft.location}
          onChange={set("location")}
        />
      </Field>
    </div>
  );
}

function ItemCard({
  item,
  section,
  onChange,
  onRemove,
}: {
  item: DraftItem;
  section: Section;
  onChange: (i: DraftItem) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const L = section.labels;
  return (
    <motion.li layout {...cardMotion} className="rounded-xl border border-border bg-background p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_10rem]">
        <Field id={`${id}-t`} label={L.title}>
          <input id={`${id}-t`} className="field-input" placeholder={L.titlePlaceholder} value={item.title} onChange={(e) => onChange({ ...item, title: e.target.value })} />
        </Field>
        <Field id={`${id}-o`} label={L.org}>
          <input id={`${id}-o`} className="field-input" placeholder={L.orgPlaceholder} value={item.org} onChange={(e) => onChange({ ...item, org: e.target.value })} />
        </Field>
        <Field id={`${id}-p`} label={L.period}>
          <input id={`${id}-p`} className="field-input" placeholder={L.periodPlaceholder} value={item.period} onChange={(e) => onChange({ ...item, period: e.target.value })} />
        </Field>
      </div>
      {section.details && (
        <div className="mt-3">
          <Field id={`${id}-d`} label="What you did" hint="One point per line. Say what you did and what changed, with numbers you can prove.">
            <textarea
              id={`${id}-d`}
              rows={3}
              className="field-input"
              value={item.details}
              onChange={(e) => onChange({ ...item, details: e.target.value })}
            />
          </Field>
        </div>
      )}
      {section.types.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Kind">
          {section.types.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={item.type === t}
              onClick={() => onChange({ ...item, type: t })}
              className={`chip cursor-pointer ${item.type === t ? "chip-navy" : "chip-muted"}`}
            >
              {t === "award" ? "Award" : t === "society" ? "Leadership" : "Volunteering"}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3 flex justify-end">
        <button type="button" className="btn-ghost !min-h-[40px] text-muted-foreground" onClick={onRemove}>
          <Trash2 size={16} aria-hidden="true" />
          Remove
        </button>
      </div>
    </motion.li>
  );
}

/** Every resume section: experience, education, projects, skills, certifications, awards. */
export function ProfileSections({ draft, onChange }: { draft: ProfileDraft; onChange: (d: ProfileDraft) => void }) {
  const id = useId();
  const updateItem = (key: string, next: DraftItem) =>
    onChange({ ...draft, items: draft.items.map((i) => (i.key === key ? next : i)) });
  const removeItem = (key: string) => onChange({ ...draft, items: draft.items.filter((i) => i.key !== key) });
  const addItem = (type: ItemType) => onChange({ ...draft, items: [...draft.items, emptyItem(type)] });

  const sectionBlock = (s: Section) => {
    const items = draft.items.filter((i) => s.types.includes(i.type));
    return (
      <section key={s.id} aria-labelledby={`${id}-${s.id}`} className="card-surface p-5 sm:p-6">
        <h3 id={`${id}-${s.id}`} className="text-lg font-semibold text-foreground">
          {s.title}
        </h3>
        <p className="text-sm text-muted-foreground">{s.hint}</p>
        <motion.ul layout className="mt-4 space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <ItemCard key={item.key} item={item} section={s} onChange={(n) => updateItem(item.key, n)} onRemove={() => removeItem(item.key)} />
            ))}
          </AnimatePresence>
        </motion.ul>
        <button type="button" className="btn-secondary mt-4 !min-h-[40px] !px-4 !py-2" onClick={() => addItem(s.addType)}>
          <Plus size={16} aria-hidden="true" />
          {s.addLabel}
        </button>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby={`${id}-summary`} className="card-surface p-5 sm:p-6">
        <label id={`${id}-summary`} htmlFor={`${id}-summary-input`} className="text-lg font-semibold text-foreground">
          Professional summary
        </label>
        <p className="text-sm text-muted-foreground">Three or four sentences. You can leave this for the AI to write later.</p>
        <textarea
          id={`${id}-summary-input`}
          rows={4}
          className="field-input mt-3"
          value={draft.summary}
          onChange={(e) => onChange({ ...draft, summary: e.target.value })}
        />
      </section>

      {SECTIONS.slice(0, 3).map(sectionBlock)}

      <section aria-labelledby={`${id}-skills`} className="card-surface p-5 sm:p-6">
        <h3 id={`${id}-skills`} className="text-lg font-semibold text-foreground">
          Skills
        </h3>
        <p className="text-sm text-muted-foreground">Group them the way a recruiter scans: a category, then the skills, separated by commas.</p>
        <motion.ul layout className="mt-4 space-y-3">
          <AnimatePresence initial={false}>
            {draft.skillGroups.map((g) => (
              <motion.li layout {...cardMotion} key={g.key} className="grid gap-3 rounded-xl border border-border bg-background p-4 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
                <Field id={`${g.key}-c`} label="Category">
                  <input
                    id={`${g.key}-c`}
                    className="field-input"
                    placeholder="Programming"
                    value={g.category}
                    onChange={(e) =>
                      onChange({ ...draft, skillGroups: draft.skillGroups.map((x) => (x.key === g.key ? { ...x, category: e.target.value } : x)) })
                    }
                  />
                </Field>
                <Field id={`${g.key}-i`} label="Skills">
                  <input
                    id={`${g.key}-i`}
                    className="field-input"
                    placeholder="Python, SQL, Excel"
                    value={g.items}
                    onChange={(e) =>
                      onChange({ ...draft, skillGroups: draft.skillGroups.map((x) => (x.key === g.key ? { ...x, items: e.target.value } : x)) })
                    }
                  />
                </Field>
                <button
                  type="button"
                  aria-label={`Remove ${g.category || "skill group"}`}
                  className="btn-ghost !min-h-[44px] !px-3 text-muted-foreground"
                  onClick={() => onChange({ ...draft, skillGroups: draft.skillGroups.filter((x) => x.key !== g.key) })}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
        <button
          type="button"
          className="btn-secondary mt-4 !min-h-[40px] !px-4 !py-2"
          onClick={() => onChange({ ...draft, skillGroups: [...draft.skillGroups, { key: newKey(), category: "", items: "" }] })}
        >
          <Plus size={16} aria-hidden="true" />
          Add a skill group
        </button>
      </section>

      {SECTIONS.slice(3).map(sectionBlock)}
    </div>
  );
}
