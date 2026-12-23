import type { Metadata } from "next";
import { CadrePage } from "@/app/tableau-de-bord/cadre-page";
import ContenuContacts from "@/app/tableau-de-bord/contenu-contacts";

export const metadata: Metadata = { title: "Fournisseurs" };

export default function Fournisseurs() {
  return (
    <CadrePage>
      <ContenuContacts direction="a_payer" />
    </CadrePage>
  );
}