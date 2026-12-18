import Link from "next/link";

export function LogoMark({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="blb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#blb)" />
      <circle cx="24" cy="38.5" r="15" fill="#ffffff" opacity="0.1" />
      <path
        d="M24 8.5c-6.4 0-11.5 4.95-11.5 11.1 0 4.1 2.1 7.05 4.85 9.15 1.05.8 1.7 1.9 1.9 3.15h9.5c.2-1.25.85-2.35 1.9-3.15 2.75-2.1 4.85-5.05 4.85-9.15 0-6.15-5.1-11.1-11.5-11.1Z"
        fill="#ffffff"
      />
      <rect x="18.2" y="33.6" width="11.6" height="2.7" rx="1.35" fill="#ffffff" />
      <rect x="19.8" y="37.8" width="8.4" height="2.6" rx="1.3" fill="#ffffff" />
      <path
        d="M24 16.2v9.4M20.2 18.4l3.8 2.2 3.8-2.2"
        stroke="#f97316"
        strokeWidth="2.1"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href="/" className="group inline-flex items-center gap-3" aria-label="Bright Light Electronics home">
      <span className="transition duration-300 group-hover:-rotate-3 group-hover:scale-105">
        <LogoMark className={compact ? "h-9 w-9" : "h-11 w-11"} />
      </span>
      <span className="leading-none">
        <span
          className={`block font-display font-bold tracking-tight ${compact ? "text-lg" : "text-[22px]"} ${
            dark ? "text-white" : "text-navy-950"
          }`}
        >
          Bright Light
        </span>
        <span
          className={`mt-1 block text-[9.5px] font-bold uppercase tracking-[0.26em] ${
            dark ? "text-ember-300" : "text-ember-600"
          }`}
        >
          Electronics · RAK
        </span>
        <span
          dir="rtl"
          lang="ar"
          className={`mt-0.5 block text-[10px] font-semibold leading-tight ${dark ? "text-ember-300/80" : "text-ember-600/80"}`}
        >
          برايت لايت للإلكترونيات
        </span>
      </span>
    </Link>
  );
}
