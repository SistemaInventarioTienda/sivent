import { MenuItem, Select } from "@mui/material";
import "./PageSizeSelect.css";

type PageSizeSelectProps = {
  value: number;
  onChange: (value: number) => void;
  options?: readonly number[];
};

export function PageSizeSelect({ value, onChange, options = [5, 10, 15] }: PageSizeSelectProps) {
  return (
    <div className="page-size-select">
      <span>Mostrar</span>

      <Select<number>
        className="page-size-select-control"
        size="small"
        value={value}
        inputProps={{ "aria-label": "Registros por página" }}
        onChange={(event) => onChange(Number(event.target.value))}
        MenuProps={{
          slotProps: {
            paper: {
              className: "page-size-select-menu",
            },
          },
        }}
      >
        {options.map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </Select>

      <span>por página</span>
    </div>
  );
}
