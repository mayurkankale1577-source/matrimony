export const PROFILE_FOR_OPTIONS = [
  { value: "self", label: "स्वतःसाठी" },
  { value: "son", label: "मुलासाठी" },
  { value: "daughter", label: "मुलीसाठी" },
  { value: "brother", label: "भावासाठी" },
  { value: "sister", label: "बहिणीसाठी" },
  { value: "relative", label: "नातेवाईकासाठी" },
  { value: "friend", label: "मित्र / मैत्रिणीसाठी" },
];

export const PROFILE_FOR_VALUES = new Set(PROFILE_FOR_OPTIONS.map((option) => option.value));

export function getProfileForLabel(value) {
  return PROFILE_FOR_OPTIONS.find((option) => option.value === value)?.label || PROFILE_FOR_OPTIONS[0].label;
}
