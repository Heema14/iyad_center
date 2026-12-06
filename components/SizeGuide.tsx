"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/lib/useScrollLock";
import {
  BODY_ROWS,
  LENGTH_ROWS,
  recommendBody,
  recommendLength,
  toInch,
  type GuideKind,
  type Recommendation,
} from "@/lib/sizes";

// «دليل المقاسات» على طريقة المتاجر الكبيرة: جدول (سم/إنش) + حاسبة «ابحثي عن مقاسك»
export default function SizeGuide({
  kind,
  sizes,
  soldOut,
  onPick,
}: {
  kind: GuideKind;
  sizes: string[]; // مقاسات هذا الموديل
  soldOut: string[]; // المنتهي منها
  onPick: (size: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [height, setHeight] = useState("");
  const [bust, setBust] = useState("");
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");
  const [result, setResult] = useState<Recommendation | "none" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useScrollLock(open);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const k = unit === "in" ? 2.54 : 1; // المدخلات تُحوَّل إلى سم
  const num = (v: string) => (v.trim() === "" ? NaN : Number(v) * k);
  const show = (cm: number) =>
    unit === "cm" ? String(cm) : String(toInch(cm));
  const range = (r: readonly number[]) => `${show(r[0])}–${show(r[1])}`;

  function find() {
    const r =
      kind === "length"
        ? recommendLength(num(height), sizes)
        : recommendBody(
            num(bust),
            num(hip),
            Number.isNaN(num(waist)) ? null : num(waist),
            sizes,
          );
    setResult(r ?? "none");
  }

  const rec = result && result !== "none" ? result : null;
  const have = (s: string) => sizes.some((x) => x.toUpperCase() === s);
  const out = (s: string) => soldOut.some((x) => x.toUpperCase() === s);
  const field =
    "num w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-forest";
  const tab = (on: boolean) =>
    `rounded-full border px-3 py-1 text-xs cursor-pointer ${on ? "border-forest bg-forest text-paper" : "border-line bg-white"}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-forest underline underline-offset-4 cursor-pointer hover:font-semibold"
      >
        دليل المقاسات
      </button>

      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && setOpen(false)}
        aria-label="دليل المقاسات"
        data-lenis-prevent
        className="modal-scroll m-auto max-h-[92vh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl p-0 backdrop:bg-ink/60"
      >
        {open && (
          <div className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-forest">دليل المقاسات</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-lg leading-none hover:border-forest cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="flex gap-2" role="group" aria-label="وحدة القياس">
              <button
                type="button"
                className={tab(unit === "cm")}
                aria-pressed={unit === "cm"}
                onClick={() => setUnit("cm")}
              >
                سم
              </button>
              <button
                type="button"
                className={tab(unit === "in")}
                aria-pressed={unit === "in"}
                onClick={() => setUnit("in")}
              >
                إنش
              </button>
            </div>

            {/* حاسبة المقاس */}
            <div className="mt-4 rounded-xl border border-line bg-forest-soft p-4">
              <h3 className="font-semibold">ابحثي عن مقاسك</h3>
              {kind === "length" ? (
                <label className="mt-3 block text-sm">
                  طولك ({unit === "cm" ? "سم" : "إنش"})
                  <input
                    id="sg-height"
                    inputMode="decimal"
                    className={`${field} mt-1`}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder={unit === "cm" ? "مثل 160" : "مثل 63"}
                  />
                </label>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <label>
                    الصدر
                    <input
                      id="sg-bust"
                      inputMode="decimal"
                      className={`${field} mt-1`}
                      value={bust}
                      onChange={(e) => setBust(e.target.value)}
                    />
                  </label>
                  <label>
                    الخصر <span className="text-xs text-muted">(اختياري)</span>
                    <input
                      id="sg-waist"
                      inputMode="decimal"
                      className={`${field} mt-1`}
                      value={waist}
                      onChange={(e) => setWaist(e.target.value)}
                    />
                  </label>
                  <label>
                    الورك
                    <input
                      id="sg-hip"
                      inputMode="decimal"
                      className={`${field} mt-1`}
                      value={hip}
                      onChange={(e) => setHip(e.target.value)}
                    />
                  </label>
                </div>
              )}
              <button
                type="button"
                onClick={find}
                className="mt-3 rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper hover:bg-ink cursor-pointer"
              >
                احسبي مقاسي
              </button>

              <div aria-live="polite" className="mt-3 text-sm">
                {result === "none" && (
                  <p>
                    تعذّر تحديد مقاس من هذه القياسات. اكتبي أرقاماً صحيحة، أو
                    اسألينا على واتساب وبنساعدك.
                  </p>
                )}
                {rec && (
                  <div>
                    <p>
                      المقاس المناسب لك:{" "}
                      <b className="num text-lg text-forest">{rec.size}</b>
                    </p>
                    {rec.note && (
                      <p className="mt-1 text-xs text-muted">{rec.note}</p>
                    )}
                    {rec.pick && !out(rec.pick.toUpperCase()) && (
                      <button
                        type="button"
                        onClick={() => {
                          onPick(rec.pick!);
                          setOpen(false);
                        }}
                        className="mt-2 rounded-full border border-forest px-4 py-1.5 text-sm text-forest hover:bg-forest hover:text-paper cursor-pointer"
                      >
                        اختاري المقاس {rec.pick}
                      </button>
                    )}
                    {rec.pick && out(rec.pick.toUpperCase()) && (
                      <p className="mt-1 text-xs text-red-700">
                        المقاس {rec.pick} نفد حالياً، اسألينا عن توفره.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* الجدول */}
            <div className="mt-5 overflow-x-auto">
              <table className="num w-full min-w-72 text-center text-sm">
                <caption className="pb-2 text-start text-xs text-muted">
                  {kind === "length" ? "المقاس يقابل طول جسمك" : "قياسات الجسم"}{" "}
                  ({unit === "cm" ? "سم" : "إنش"})
                </caption>
                <thead>
                  {kind === "length" ? (
                    <tr className="bg-forest-soft">
                      <th className="p-2">المقاس</th>
                      <th className="p-2">الطول الموصى به</th>
                      <th className="p-2">في هذا الموديل</th>
                    </tr>
                  ) : (
                    <tr className="bg-forest-soft">
                      <th className="p-2">المقاس</th>
                      <th className="p-2">الصدر</th>
                      <th className="p-2">الخصر</th>
                      <th className="p-2">الورك</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {kind === "length"
                    ? LENGTH_ROWS.map((r) => (
                        <tr
                          key={r.size}
                          className={`border-b border-line ${rec?.size === r.size ? "bg-gold/25 font-semibold" : ""}`}
                        >
                          <td className="p-2">{r.size}</td>
                          <td className="p-2">{range([r.min, r.max])}</td>
                          <td className="p-2 text-xs">
                            {out(r.size) ? "نفد" : have(r.size) ? "متوفر" : "—"}
                          </td>
                        </tr>
                      ))
                    : BODY_ROWS.map((r) => (
                        <tr
                          key={r.size}
                          className={`border-b border-line ${rec?.size === r.size ? "bg-gold/25 font-semibold" : ""} ${have(r.size) ? "" : "text-muted"}`}
                        >
                          <td className="p-2">
                            {r.size}
                            {have(r.size) && (
                              <span className="ms-1 text-[10px] text-forest">
                                {out(r.size) ? "(نفد)" : "●"}
                              </span>
                            )}
                          </td>
                          <td className="p-2">{range(r.bust)}</td>
                          <td className="p-2">{range(r.waist)}</td>
                          <td className="p-2">{range(r.hip)}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 text-sm">
              <h3 className="font-semibold">كيف تقيسين؟</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-ink/80">
                {kind === "length" ? (
                  <>
                    <li>
                      قفي مستقيمة بدون كعب، وقيسي طولك من الرأس إلى الأرض.
                    </li>
                    <li>
                      إذا طولك بين مقاسين اختاري الأكبر، ومع الكعب العالي زيدي
                      مقاساً.
                    </li>
                    <li>
                      العباية تصل غالباً إلى الكاحل، وحافتها يمكن تقصيرها.
                    </li>
                  </>
                ) : (
                  <>
                    <li>الصدر: حول أعرض نقطة، والشريط مستوٍ مع الأرض.</li>
                    <li>الخصر: حول أنحف نقطة من الجسم، بدون شدّ.</li>
                    <li>الورك: حول أعرض نقطة من الوركين.</li>
                    <li>
                      إذا قياسك بين مقاسين اختاري الأكبر. الملابس الواسعة تحتاج
                      زيادة 5–10 سم.
                    </li>
                  </>
                )}
              </ul>
              <p className="mt-4 rounded-lg bg-paper px-3 py-2 text-xs text-muted">
                هذا جدول إرشادي عام، وقد يختلف المقاس قليلاً من موديل لآخر.
                للتأكد اسألينا على واتساب قبل الطلب.
              </p>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
