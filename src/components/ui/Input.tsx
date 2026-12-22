import type { InputHTMLAttributes, ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string | null;
  hint?: string;
  leftIcon?: ReactNode;
  showPasswordToggle?: boolean;
}

export function Input({
  label,
  id,
  error,
  hint,
  leftIcon,
  showPasswordToggle = false,
  type = 'text',
  className = '',
  ...rest
}: InputProps) {
  const [visible, setVisible] = useState(false);
  const resolvedType = showPasswordToggle ? (visible ? 'text' : 'password') : type;

  const inputClasses = [
    'field-input',
    leftIcon ? 'has-icon' : '',
    showPasswordToggle ? 'has-action' : '',
    error ? 'has-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="field-input-wrap">
        {leftIcon && (
          <span className="field-icon" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          type={resolvedType}
          className={inputClasses}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          {...rest}
        />
        {showPasswordToggle && (
          <button
            type="button"
            className="field-action"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
      {!error && hint && (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      )}
    </div>
  );
}
