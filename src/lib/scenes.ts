import diriyah from "@/assets/diriyah.jpg.asset.json";
import okaz from "@/assets/okaz.jpg.asset.json";
import caravan from "@/assets/caravan.jpg.asset.json";

export type SceneId = "diriyah" | "okaz" | "caravan";

export const SCENES: Record<SceneId, { title: string; image: string; place: string }> = {
  diriyah: { title: "الدرعية", image: diriyah.url, place: "الدرعية — حي الطريف" },
  okaz: { title: "سوق عكاظ", image: okaz.url, place: "سوق عكاظ — الطائف" },
  caravan: { title: "طريق القوافل", image: caravan.url, place: "العُلا — الحِجر" },
};

export type Preset = {
  id: SceneId;
  label: string;
  audience: string;
  prompt: string;
  format: CoverageFormat;
  emoji: string;
};

export type CoverageFormat = "breaking" | "debate" | "live";
export type Dialect = "najdi" | "hijazi" | "fusha";

export const FORMATS: { id: CoverageFormat; label: string }[] = [
  { id: "breaking", label: "نشرة عاجلة" },
  { id: "debate", label: "مناظرة حية" },
  { id: "live", label: "بث مباشر تفاعلي" },
];

export const LENGTHS: { id: "short" | "full"; label: string }[] = [
  { id: "short", label: "مقطع قصير (أقل من دقيقة)" },
  { id: "full", label: "القصة كاملة (5 دقائق+)" },
];

export const DIALECTS: { id: Dialect; label: string }[] = [
  { id: "najdi", label: "نجدية" },
  { id: "hijazi", label: "حجازية" },
  { id: "fusha", label: "فصحى" },
];

export const PRESETS: Preset[] = [
  {
    id: "diriyah",
    emoji: "🗡️",
    label: "نشرة أنباء التأسيس",
    audience: "للمناسبات والأيام الوطنية",
    prompt: "غطّ لي يوم تأسيس الدولة السعودية الأولى في الدرعية عام 1727م كأنه بث مباشر",
    format: "breaking",
  },
  {
    id: "okaz",
    emoji: "📜",
    label: "منبر شعراء عكاظ",
    audience: "للثقافة والأدب واللغة العربية",
    prompt: "النابغة الذبياني يحكّم بين الشعراء في سوق عكاظ ويعلّق على قصائدهم مباشرة",
    format: "debate",
  },
  {
    id: "caravan",
    emoji: "🐫",
    label: "يوميات قوافل التجارة",
    audience: "للسياحة والتراث الوطني",
    prompt: "تغطية حية لقافلة تجارية محمّلة بالبخور تمر بالعلا والحِجر، يرويها تاجر من ذلك الزمن",
    format: "live",
  },
];
