import { CustomSelect } from "../CustomSelect";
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

      <CustomSelect
        label="Registros por página"
        showLabel={false}
        value={String(value)}
        options={options.map((option) => ({
          value: String(option),
          label: String(option),
        }))}
        onChange={(selected) => onChange(Number(selected))}
      />

      <span>por página</span>
    </div>
  );
}
