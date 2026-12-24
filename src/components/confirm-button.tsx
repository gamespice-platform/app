import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> & {
    onConfirm: () => void
    children: ReactNode
}

/** A destructive button that needs a second click. Moving focus away disarms it. */
export const ConfirmButton = ({ onConfirm, children, onBlur, ...rest }: Props) => {
    const [armed, setArmed] = useState(false)

    return (
        <button
            {...rest}
            type="button"
            onClick={() => {
                setArmed(!armed)
                if (armed) onConfirm()
            }}
            onBlur={(event) => {
                setArmed(false)
                onBlur?.(event)
            }}
        >
            {armed ? <span className="text-xs text-danger">Delete?</span> : children}
        </button>
    )
}
