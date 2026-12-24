import { FiCheck } from 'react-icons/fi'

/**
 * A few exclusive choices, all visible at once: for the settings where reading
 * the alternatives is the point. A choice that cannot be used stays on screen
 * with its reason.
 */
export default function ChoiceCards<T extends string>({
    label,
    hint,
    value,
    options,
    onChange,
}: {
    label: string
    hint?: string
    value: string
    options: readonly { value: T; label: string; hint?: string; disabled?: boolean }[]
    onChange: (next: T) => void
}) {
    return (
        <fieldset className="flex flex-col gap-1.5">
            <legend className="gs-eyebrow mb-1.5">{label}</legend>

            {hint && <p className="text-[11px] text-muted">{hint}</p>}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {options.map((option) => {
                    const on = option.value === value

                    return (
                        <label
                            key={option.value}
                            className={`gs-card flex cursor-pointer items-start gap-2 p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-accent ${
                                on ? 'border-accent bg-accent/10' : 'hover:border-accent/60'
                            } ${option.disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                        >
                            <input
                                type="radio"
                                name={label}
                                className="sr-only"
                                checked={on}
                                disabled={option.disabled}
                                onChange={() => onChange(option.value)}
                            />
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs font-semibold">{option.label}</span>
                                {option.hint && (
                                    <span className="block text-[11px] text-muted">{option.hint}</span>
                                )}
                            </span>
                            {on && <FiCheck className="size-4 shrink-0 text-accent" aria-hidden />}
                        </label>
                    )
                })}
            </div>
        </fieldset>
    )
}
