import { MenuItem, Select } from "@mui/material";
import "./CustomSelect.css";

type SelectOption = {
  value: string;
  label: string;
};

type CustomSelectProps = {
  label: string;
  options: readonly SelectOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  showLabel?: boolean;
  onChange?: (value: string) => void;
};

export function CustomSelect({
  label,
  options,
  name,
  value,
  defaultValue,
  disabled = false,
  showLabel = true,
  onChange,
}: CustomSelectProps) {
  return (
    <div className={`custom-select-field${showLabel ? " custom-select-field--labeled" : ""}`}>
      {showLabel && <span>{label}</span>}

      <Select<string>
        className="custom-select-control"
        size="small"
        fullWidth={showLabel}
        name={name}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        inputProps={{ "aria-label": label }}
        onChange={(event) => onChange?.(event.target.value)}
        MenuProps={{
          slotProps: {
            paper: {
              className: "custom-select-menu",
            },
          },
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </div>
  );
}
