import type { Metadata } from "next";
import { connection } from "next/server";
import { CadrePage } from "@/app/tableau-de-bord/cadre-page";
import { exigerUtilisateur } from "@/app/tableau-de-bord/donnees";
import ContenuNotifications from "./contenu-notifications";

export const metadata: Metadata = { title: "Notifications" };

async function Contenu() {
  await connection();
  await exigerUtilisateur();
  return <ContenuNotifications />;
}

export default function Notifications() {
  return (
    <CadrePage largeur="max-w-3xl">
      <Contenu />
    </CadrePage>
  );
}