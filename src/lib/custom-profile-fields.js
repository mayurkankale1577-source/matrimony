export const EMPTY_CUSTOM_PROFILE_FIELDS = { personal: [], family: [] };

export function normalizeCustomProfileFields(input) {
  let value = input;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = EMPTY_CUSTOM_PROFILE_FIELDS;
    }
  }

  const normalizeSection = (items) => (Array.isArray(items) ? items : [])
    .slice(0, 12)
    .map((item) => ({
      label: String(item?.label || "").trim().slice(0, 40),
      value: String(item?.value || "").trim().slice(0, 1000),
    }))
    .filter((item) => item.label && item.value);

  return {
    personal: normalizeSection(value?.personal),
    family: normalizeSection(value?.family),
  };
}
