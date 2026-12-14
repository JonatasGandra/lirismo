"use client";

type Props = {
  /** Só dá para avisar o que está publicado. */
  enabled: boolean;
  kind: "poem" | "song";
  /** Post novo: já vem marcada. Edição: desmarcada (marque para avisar de novo). */
  isNew: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
};

/**
 * "Notificar no app": ao salvar, quem ativou os avisos no app instalado
 * recebe uma notificação (com o lírio) que abre o poema ou a música.
 */
export function PushCheckbox({ enabled, kind, isNew, checked, onChange, disabled }: Props) {
  const off = !enabled || disabled;
  const what = kind === "poem" ? "o poema" : "a música";
  return (
    <label className={`flex items-start gap-3${off ? " opacity-50" : ""}`}>
      <input
        type="checkbox"
        name="push"
        className="checkbox mt-1"
        disabled={off}
        {...(checked === undefined
          ? { defaultChecked: isNew }
          : { checked: checked && enabled, onChange: (event) => onChange?.(event.target.checked) })}
      />
      <span>
        Notificar no app
        <span className="field-hint mt-1 block">
          {!enabled
            ? "Só para posts publicados."
            : isNew
              ? `Ao salvar, chega um aviso no celular de quem tem o app, que abre ${what}.`
              : `Marque para avisar de novo no app (por exemplo, se ${what} mudou bastante).`}
        </span>
      </span>
    </label>
  );
}
