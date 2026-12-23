"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icone } from "@/app/icone";

export type TypeMessage = "succes" | "erreur" | "info";
type Message = { id: number; type: TypeMessage; texte: string };
type Contexte = { afficher: (type: TypeMessage, texte: string) => void };

const ContexteMessages = createContext<Contexte | null>(null);

const DUREE: Record<TypeMessage, number> = { succes: 5000, info: 5000, erreur: 9000 };
const MAXIMUM = 4;
const STYLE: Record<TypeMessage, { icone: "coche" | "alerte" | "info"; classe: string }> = {
  succes: { icone: "coche", classe: "bg-brand-soft text-brand-text" },
  erreur: { icone: "alerte", classe: "bg-danger-soft text-danger" },
  info: { icone: "info", classe: "bg-subtle text-muted" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const compteur = useRef(0);

  const fermer = useCallback((id: number) => {
    setMessages((liste) => liste.filter((m) => m.id !== id));
  }, []);

  const afficher = useCallback(
    (type: TypeMessage, texte: string) => {
      compteur.current += 1;
      const id = compteur.current;
      setMessages((liste) => [...liste.slice(-(MAXIMUM - 1)), { id, type, texte }]);
      window.setTimeout(() => fermer(id), DUREE[type]);
    },
    [fermer]
  );

  const valeur = useMemo(() => ({ afficher }), [afficher]);

  return (
    <ContexteMessages.Provider value={valeur}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:inset-x-auto md:bottom-6 md:right-6 md:items-end">
        {messages.map((m) => (
          <div
            key={m.id}
            role={m.type === "erreur" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm animate-[apparition_0.25s_ease-out_both] items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-lg motion-reduce:animate-none"
          >
            <span
              aria-hidden="true"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${STYLE[m.type].classe}`}
            >
              <Icone nom={STYLE[m.type].icone} className="h-4 w-4" />
            </span>
            <p className="min-w-0 flex-1 pt-1 text-base text-ink">{m.texte}</p>
            <button
              type="button"
              onClick={() => fermer(m.id)}
              aria-label="Fermer le message"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-canvas hover:text-ink"
            >
              <Icone nom="fermer" className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ContexteMessages.Provider>
  );
}

export function useToast(): Contexte {
  const contexte = useContext(ContexteMessages);
  if (!contexte) throw new Error("useToast doit être utilisé dans un ToastProvider.");
  return contexte;
}