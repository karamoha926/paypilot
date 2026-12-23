import type { Metadata } from "next";
import { CadrePage } from "@/app/tableau-de-bord/cadre-page";
import ContenuContacts from "@/app/tableau-de-bord/contenu-contacts";

export const metadata: Metadata = { title: "Clients" };

export default function Clients() {
  return (
    <CadrePage>
      <ContenuContacts direction="a_encaisser" />
    </CadrePage>
  );
}