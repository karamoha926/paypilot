import { NOM_PARTIES } from "@/lib/marque";

/** Logo du produit : le carré bleu nuit avec le rond vert (€), et le nom en deux tons. */
export default function Logo({
  className = "",
  taille = 40,
}: {
  className?: string;
  taille?: number;
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg
        aria-hidden="true"
        width={taille}
        height={taille}
        viewBox="0 0 48 48"
        fill="none"
        className="shrink-0"
      >
        <rect width="48" height="48" rx="12" fill="#0f1f3d" />
        <circle cx="24" cy="24" r="14" fill="#059669" />
        <text
          x="24"
          y="31"
          textAnchor="middle"
          fontSize="20"
          fontWeight="700"
          fill="#ffffff"
          fontFamily="system-ui, sans-serif"
        >
          €
        </text>
      </svg>
      <span className="text-2xl font-extrabold tracking-tight text-[#0f1f3d]">
        {NOM_PARTIES[0]}
        <span className="text-emerald-600">{NOM_PARTIES[1]}</span>
      </span>
    </div>
  );
}