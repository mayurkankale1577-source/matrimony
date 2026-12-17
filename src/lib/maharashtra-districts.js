export const MAHARASHTRA_DISTRICTS = [
  "नागपूर",
  "अमरावती",
  "अकोला",
  "बुलढाणा",
  "वाशीम",
  "यवतमाळ",
  "वर्धा",
  "चंद्रपूर",
  "गडचिरोली",
  "गोंदिया",
  "भंडारा",
  "छत्रपती संभाजीनगर",
  "जालना",
  "बीड",
  "धाराशिव (उस्मानाबाद)",
  "लातूर",
  "नांदेड",
  "परभणी",
  "हिंगोली",
];

const DISTRICT_ALIASES = {
  "नागपूर": ["nagpur", "नागपुर"],
  "अमरावती": ["amravati"],
  "अकोला": ["akola"],
  "बुलढाणा": ["buldhana", "बुलढाना"],
  "वाशीम": ["washim"],
  "यवतमाळ": ["yavatmal", "यवतमाल"],
  "वर्धा": ["wardha"],
  "चंद्रपूर": ["chandrapur", "चंद्रपुर"],
  "गडचिरोली": ["gadchiroli"],
  "गोंदिया": ["gondia"],
  "भंडारा": ["bhandara"],
  "छत्रपती संभाजीनगर": ["sambhajinagar", "chhatrapati sambhajinagar", "aurangabad", "संभाजीनगर", "औरंगाबाद"],
  "जालना": ["jalna"],
  "बीड": ["beed", "बीड जिल्हा"],
  "धाराशिव (उस्मानाबाद)": ["dharashiv", "osmanabad", "धाराशिव", "उस्मानाबाद"],
  "लातूर": ["latur"],
  "नांदेड": ["nanded"],
  "परभणी": ["parbhani"],
  "हिंगोली": ["hingoli"],
};

const normalizeDistrict = (value) => String(value || "").trim().toLocaleLowerCase("mr-IN");

export function getDistrictFilterValues(value) {
  const district = String(value || "").trim();
  const canonical = MAHARASHTRA_DISTRICTS.find((item) =>
    normalizeDistrict(item) === normalizeDistrict(district)
    || (DISTRICT_ALIASES[item] || []).some((alias) => normalizeDistrict(alias) === normalizeDistrict(district))
  );
  return canonical ? [canonical, ...(DISTRICT_ALIASES[canonical] || [])] : [district];
}

export function getCanonicalDistrict(value) {
  const district = String(value || "").trim();
  return MAHARASHTRA_DISTRICTS.find((item) =>
    normalizeDistrict(item) === normalizeDistrict(district)
    || (DISTRICT_ALIASES[item] || []).some((alias) => normalizeDistrict(alias) === normalizeDistrict(district))
  ) || "";
}
