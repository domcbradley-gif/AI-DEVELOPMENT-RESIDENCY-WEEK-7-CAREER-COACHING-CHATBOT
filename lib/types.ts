// Shared domain types for the career-coaching chatbot.

export type Occupation = {
  socCode: string;
  title: string;
  description: string;
  tasks: string[];
  skills: string[];
  knowledge: string[];
  education?: string; // typical entry level (BLS, falling back to O*NET Job Zone)
  experience?: string; // BLS work experience in a related occupation
  onJobTraining?: string; // BLS typical on-the-job training (apprenticeship/OJT)
  medianWage?: number; // BLS median annual wage
  outlook?: string; // BLS projected growth summary
  altTitles?: string[];
  related?: Citation[]; // "careers like this" (O*NET related occupations)
  workContext?: string[]; // plain-language working-condition signals
  automation?: string; // automation-exposure estimate
  growthPct?: number;
};

export type Citation = { socCode: string; title: string };

// Compact facts for the primary occupation, shown as a "fact card" beside the
// answer so pay / outlook / education are scannable at a glance.
export type OccupationFacts = {
  socCode: string;
  title: string;
  medianWage?: number;
  outlook?: string;
  education?: string;
  experience?: string;
  onJobTraining?: string;
  workContext?: string[];
  automation?: string;
};

// Every answer is grounded (built only from retrieved O*NET context) or an
// honest fallback. `clarify` is set when the system needs one clarifying answer.
export type ChatResponse = {
  answer: string;
  citations: Citation[];
  grounded: boolean;
  primary?: OccupationFacts;
  relatedRoles?: Citation[];
  comparison?: OccupationFacts[]; // two occupations for a side-by-side compare
  clarify?: string;
};
