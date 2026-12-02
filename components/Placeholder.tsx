// رسمة بديلة للموديل عندما لا تتوفر صورة: قميص بسيط بلون يعتمد على المعرّف
const tones: [string, string][] = [
  ["#e3ebe8", "#14403b"],
  ["#f1e6d2", "#8a6420"],
  ["#e4e6ee", "#2b3a67"],
  ["#efe3e1", "#7a3b35"],
  ["#e8ecdd", "#4c5b22"],
  ["#e7e3ee", "#51396e"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export default function Placeholder({
  seed,
  label,
}: {
  seed: string;
  label: string;
}) {
  const [bg, fg] = tones[hash(seed) % tones.length];
  return (
    <svg
      viewBox="0 0 100 125"
      role="img"
      aria-label={label}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="100" height="125" fill={bg} />
      <circle cx="82" cy="20" r="26" fill={fg} opacity="0.07" />
      <circle cx="14" cy="108" r="34" fill={fg} opacity="0.07" />
      <path
        d="M40 26 Q50 20 60 26 L74 40 L88 78 L78 82 L70 62 L74 112 L26 112 L30 62 L22 82 L12 78 L26 40 Z"
        fill={fg}
        opacity="0.9"
      />
    </svg>
  );
}
