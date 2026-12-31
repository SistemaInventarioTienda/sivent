import { useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Button } from "../Button";

type InputProps = ComponentProps<"input"> & { label: string };

export function TextField({ label, ...props }: InputProps) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}

export function IconField({
  label,
  icon,
  endAction,
  ...props
}: InputProps & { icon: ReactNode; endAction?: ReactNode }) {
  return (
    <div className="field">
      {icon}
      <input aria-label={label} placeholder={label} {...props} />
      {endAction}
    </div>
  );
}

export function Checkbox({
  label,
  labelClassName,
  ...props
}: Omit<InputProps, "type"> & { labelClassName?: string }) {
  return (
    <label className={labelClassName}>
      <input type="checkbox" {...props} />
      {label}
    </label>
  );
}

export function SelectField({
  label,
  suffix,
  ...props
}: ComponentProps<"select"> & { label: string; suffix?: string }) {
  return (
    <label>
      {label}
      <select {...props} />
      {suffix}
    </label>
  );
}

export function PasswordField({
  name,
  text,
  current = false,
}: {
  name: string;
  text: string;
  current?: boolean;
}) {
  const [visible, show] = useState(false);
  return (
    <IconField
      label={text}
      icon={<Lock size={20} />}
      name={name}
      required
      minLength={current ? 1 : 6}

      autoComplete={current ? "current-password" : "new-password"}
      type={visible ? "text" : "password"}
      endAction={
        <Button
          variant="icon"
          aria-label={(visible ? "Ocultar " : "Mostrar ") + text}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </Button>
      }
    />
  );
}
