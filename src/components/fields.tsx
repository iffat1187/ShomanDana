import type { ComponentProps, ReactNode } from "react";

type Base = { label: string; name: string; hint?: ReactNode };

export function TextField({ label, name, hint, id = name, ...rest }: Base & ComponentProps<"input">) {
  return (
    <div><label className="label" htmlFor={id}>{label}</label>
      <input id={id} name={name} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...rest} />
      {hint && <p id={`${id}-hint`} className="mt-1 text-[.93rem] text-soft">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, name, hint, id = name, ...rest }: Base & ComponentProps<"textarea">) {
  return (
    <div><label className="label" htmlFor={id}>{label}</label>
      <textarea id={id} name={name} rows={3} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...rest} />
      {hint && <p id={`${id}-hint`} className="mt-1 text-[.93rem] text-soft">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, name, hint, options, empty, id = name, ...rest }:
  Base & { options: Record<string, string>; empty?: string } & ComponentProps<"select">) {
  return (
    <div><label className="label" htmlFor={id}>{label}</label>
      <select id={id} name={name} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...rest}>
        {empty !== undefined && <option value="">{empty}</option>}
        {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      {hint && <p id={`${id}-hint`} className="mt-1 text-[.93rem] text-soft">{hint}</p>}
    </div>
  );
}

export function Choices({ legend, name, options, type = "checkbox", chosen = [], onChange, hint }: {
  legend: string; name: string; options: Record<string, string>; type?: "checkbox" | "radio"; chosen?: string[];
  onChange?: (value: string, on: boolean) => void; hint?: string;
}) {
  return (
    <fieldset><legend className="label">{legend}</legend>{hint && <p className="mb-2 text-[.93rem] text-soft">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([k, v]) => (
          <label key={k} className="chip">
            <input type={type} name={name} value={k} {...(onChange
              ? { checked: chosen.includes(k), onChange: (e) => onChange(k, e.target.checked) }
              : { defaultChecked: chosen.includes(k) })} />{v}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
