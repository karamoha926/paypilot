"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { messagePourCode } from "@/lib/messages-url";
import { useToast } from "./toasts";

/** Affiche le message demandé par l'adresse (?message=...), puis nettoie l'adresse. */
export default function MessageUrl() {
  const parametres = useSearchParams();
  const chemin = usePathname();
  const router = useRouter();
  const { afficher } = useToast();
  const code = parametres.get("message");

  useEffect(() => {
    if (!code) return;
    const message = messagePourCode(code);
    if (message) afficher(message.type, message.texte);
    const reste = new URLSearchParams(parametres.toString());
    reste.delete("message");
    const suite = reste.toString();
    router.replace(suite ? `${chemin}?${suite}` : chemin, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return null;
}