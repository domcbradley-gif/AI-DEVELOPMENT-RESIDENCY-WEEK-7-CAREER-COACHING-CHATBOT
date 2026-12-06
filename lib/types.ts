// Shared domain types for the career-coaching chatbot.

export type Occupation = {
  socCode: string;
  title: string;
  description: string;
  tasks: string[];
  skills: string[];
  knowledge: string[];
  education?: string; // typical entry level (O*NET Job Zone summary)
  medianWage?: number; // BLS median annual wage
  outlook?: string; // growth / Bright Outlook summary
  altTitles?: string[];
};

export type Citation = { socCode: string; title: string };

// Every answer is grounded (built only from retrieved O*NET context) or an
// honest fallback. `clarify` is set when the system needs one clarifying answer.
export type ChatResponse = {
  answer: string;
  citations: Citation[];
  grounded: boolean;
  clarify?: string;
};
