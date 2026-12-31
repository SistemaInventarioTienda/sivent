import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "icon";
};

export function Button({ variant = "primary", type = "button", className, ...props }: ButtonProps) {
  const classes = [variant !== "primary" && variant, className].filter(Boolean).join(" ");
  return <button type={type} className={classes || undefined} {...props} />;
}
