import { cache } from "react";
import { getData } from "./db";

// generateMetadata والصفحة كلاهما يحتاج البيانات: cache تخلّي الطلب يتنفذ مرة واحدة فقط
export const load = cache(() => getData());
