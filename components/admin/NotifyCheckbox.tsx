"use client";

type Props = {
  /** Só dá para avisar o que está publicado. */
  enabled: boolean;
  kind: "poem" | "song";
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
};

/**
 * "Avisar a Milly por e-mail": desmarcada por padrão. Se marcada (e o post
 * estiver publicado), ao salvar sai um e-mail com o link do post.
 */
export function NotifyCheckbox({ enabled, kind, checked, onChange, disabled }: Props) {
  const off = !enabled || disabled;
  return (
    <label className={`flex items-start gap-3${off ? " opacity-50" : ""}`}>
      <input
        type="checkbox"
        name="notify"
        className="checkbox mt-1"
        disabled={off}
        {...(checked === undefined
          ? {}
          : { checked: checked && enabled, onChange: (event) => onChange?.(event.target.checked) })}
      />
      <span>
        Avisar a Milly por e-mail
        <span className="field-hint mt-1 block">
          {enabled
            ? `Ao salvar, ela recebe um e-mail com o link ${kind === "poem" ? "do poema" : "da música"}.`
            : "Só para posts publicados."}
        </span>
      </span>
    </label>
  );
}
