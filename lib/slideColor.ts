// ألوان الشرائح: الأسماء القديمة (forest/ink/gold) تبقى كما هي، وأي لون آخر يُحفظ كرمز hex مثل #7a1f3d
export const LEGACY = { forest: "#14403b", ink: "#11181f", gold: "#c79a3b" } as const;

// ألوان جاهزة تظهر في لوحة التحكم، وبجانبها منتقي حر لأي لون
export const PRESETS: { value: string; name: string }[] = [
  { value: "forest", name: "أخضر" },
  { value: "ink", name: "أسود" },
  { value: "gold", name: "ذهبي" },
  { value: "#7a1f3d", name: "عنابي" },
  { value: "#1e3a5f", name: "كحلي" },
  { value: "#5b3a6e", name: "بنفسجي" },
  { value: "#c9778f", name: "وردي" },
  { value: "#e8dcc8", name: "بيج" },
  { value: "#8fa88a", name: "زيتي فاتح" },
  { value: "#1f6f6b", name: "تركوازي" },
  { value: "#b5532f", name: "قرميدي" },
];

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export const isLegacy = (v: unknown): v is keyof typeof LEGACY => typeof v === "string" && v in LEGACY;
export const isValidTheme = (v: unknown) => isLegacy(v) || isHex(v);

// رمز اللون الفعلي لأي قيمة محفوظة (قيمة غير معروفة = الأخضر)
export const hexOf = (theme: string): string => (isHex(theme) ? theme.toLowerCase() : isLegacy(theme) ? LEGACY[theme] : LEGACY.forest);

const lin = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
// لون الكتابة المناسب فوق الخلفية: الداكن أو الفاتح، أيهما أوضح (نسبة التباين الأعلى)
export function textOn(bg: string): "#11181f" | "#f5f6f4" {
  const L = luminance(bg);
  const dark = (L + 0.05) / (luminance("#11181f") + 0.05);
  const light = (luminance("#f5f6f4") + 0.05) / (L + 0.05);
  return dark >= light ? "#11181f" : "#f5f6f4";
}
export const fgOf = (theme: string) => textOn(hexOf(theme));
