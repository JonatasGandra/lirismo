import type { Metadata } from "next";
import Link from "next/link";
import { Ornament } from "@/components/lily/Ornament";

export const metadata: Metadata = { title: "Sem conexão" };

// Mostrada pelo service worker (public/sw.js) quando não há internet e a
// página pedida ainda não foi guardada no aparelho.
export default function OfflinePage() {
  return (
    <div className="offline">
      <Ornament />
      <h1 className="offline-title">Sem conexão</h1>
      <p className="offline-text">
        Os poemas que já passaram por aqui continuam guardados no aparelho. Assim que a internet voltar, o resto
        chega.
      </p>
      <Link href="/" className="btn">
        Voltar ao início
      </Link>
    </div>
  );
}
