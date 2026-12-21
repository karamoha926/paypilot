/** Petites illustrations du tableau de bord (images vectorielles, sans fichier à charger). */

export function CocheAnimee({ taille = 40 }: { taille?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={taille}
      height={taille}
      viewBox="0 0 40 40"
      fill="none"
      className="shrink-0"
    >
      <circle
        cx="20"
        cy="20"
        r="18"
        stroke="#059669"
        strokeWidth="3"
        className="coche-cercle"
      />
      <path
        d="M11 21l6 6 12-13"
        stroke="#059669"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="coche-trait"
      />
    </svg>
  );
}

export function IllustrationFacture() {
  return (
    <svg
      aria-hidden="true"
      width="120"
      height="120"
      viewBox="0 0 120 120"
      fill="none"
      className="mx-auto mb-4"
    >
      <rect
        x="26"
        y="14"
        width="64"
        height="86"
        rx="8"
        style={{ fill: "var(--surface)", stroke: "var(--line-strong)" }}
        strokeWidth="3"
      />
      <path
        d="M44 38h28M44 52h28M44 66h16"
        stroke="#cbd5e1"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="84" cy="84" r="20" fill="#059669" />
      <text
        x="84"
        y="92"
        textAnchor="middle"
        fontSize="24"
        fontWeight="700"
        fill="#ffffff"
        fontFamily="system-ui, sans-serif"
      >
        €
      </text>
    </svg>
  );
}