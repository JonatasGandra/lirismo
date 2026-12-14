"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  /** id do título (aria-labelledby). */
  labelledBy: string;
  children: ReactNode;
};

const CLOSE_MS = 320;

/**
 * Folha que sobe do pé da tela, como nos apps (no computador, um cartão no
 * centro). Usa <dialog> nativo: o foco fica dentro dela, Esc fecha e o resto
 * da página fica inerte. Tocar fora também fecha.
 */
export function Sheet({ open, onClose, labelledBy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.dataset.state = "open";
      return;
    }
    if (!open && dialog.open) {
      dialog.dataset.state = "closing";
      const timer = window.setTimeout(() => {
        dialog.close();
        delete dialog.dataset.state;
      }, CLOSE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      // a rolagem suave (Lenis) não mexe na página por trás da folha
      data-lenis-prevent=""
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // o clique no fundo (fora do cartão) chega no próprio <dialog>
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {/* autoFocus: ao abrir, o foco vai para a folha, não para o 1º botão */}
      {/* eslint-disable-next-line jsx-a11y/no-autofocus -- é o comportamento esperado de um diálogo */}
      <div className="sheet-card" tabIndex={-1} autoFocus>
        <span className="sheet-grabber" aria-hidden="true" />
        {children}
      </div>
    </dialog>
  );
}
