// RIASEC interest areas (O*NET) with plain-language labels for the
// "What fits me" picker. `value` matches the O*NET interest Element Name
// stored on each occupation.
export const INTEREST_OPTIONS = [
  {
    value: "Realistic",
    label: "Hands-on & practical",
    desc: "Building, fixing, working outdoors or with tools and machines.",
  },
  {
    value: "Investigative",
    label: "Ideas & problem-solving",
    desc: "Researching, analyzing, and figuring out how things work.",
  },
  {
    value: "Artistic",
    label: "Creative & expressive",
    desc: "Designing, writing, performing, or making things.",
  },
  {
    value: "Social",
    label: "Helping people",
    desc: "Teaching, caring for, advising, or supporting others.",
  },
  {
    value: "Enterprising",
    label: "Leading & persuading",
    desc: "Starting things, selling, leading, and making decisions.",
  },
  {
    value: "Conventional",
    label: "Organized & detailed",
    desc: "Working with data, records, structure, and clear procedures.",
  },
] as const;
