// Shared filter options for the "Find careers" browse mode. Used by both the
// filter API and the Browse UI so they always agree.

export const EDUCATION_OPTIONS = [
  {
    value: "none",
    label: "No college required",
    raw: [
      "No formal educational credential",
      "High school diploma or equivalent",
      "Some college, no degree",
      "Postsecondary nondegree award",
    ],
  },
  { value: "associate", label: "Associate's degree", raw: ["Associate's degree"] },
  { value: "bachelor", label: "Bachelor's degree", raw: ["Bachelor's degree"] },
  {
    value: "graduate",
    label: "Master's or higher",
    raw: ["Master's degree", "Doctoral or professional degree"],
  },
] as const;

export const EXPERIENCE_OPTIONS = [
  { value: "none", label: "No experience needed" },
  { value: "under5", label: "Under 5 years" },
  { value: "5plus", label: "5+ years" },
] as const;

export const FIELD_OPTIONS = [
  { value: "11-", label: "Management" },
  { value: "13-", label: "Business & Finance" },
  { value: "15-", label: "Computer & Math" },
  { value: "17-", label: "Architecture & Engineering" },
  { value: "19-", label: "Science" },
  { value: "21-", label: "Community & Social Service" },
  { value: "23-", label: "Legal" },
  { value: "25-", label: "Education & Training" },
  { value: "27-", label: "Arts, Design & Media" },
  { value: "29-", label: "Healthcare" },
  { value: "31-", label: "Healthcare Support" },
  { value: "33-", label: "Protective Service" },
  { value: "35-", label: "Food & Hospitality" },
  { value: "37-", label: "Building & Grounds Care" },
  { value: "39-", label: "Personal Care & Service" },
  { value: "41-", label: "Sales" },
  { value: "43-", label: "Office & Admin" },
  { value: "45-", label: "Farming & Outdoors" },
  { value: "47-", label: "Construction & Trades" },
  { value: "49-", label: "Installation & Repair" },
  { value: "51-", label: "Production" },
  { value: "53-", label: "Transportation" },
] as const;
