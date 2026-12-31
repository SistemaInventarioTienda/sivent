import { Pagination as MuiPagination } from "@mui/material";
import "./Pagination.css";

type PaginationProps = {
  page: number;
  pageSize: number;
  totalRecords: number;
  onChange: (page: number) => void;
};

export function Pagination({ page, pageSize, totalRecords, onChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const firstRecord = totalRecords === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastRecord = Math.min(page * pageSize, totalRecords);

  return (
    <footer className="pagination">
      <span className="pagination-summary" aria-live="polite">
        Mostrando {firstRecord}–{lastRecord} de {totalRecords} registros
      </span>

      <MuiPagination
        aria-label="Paginación"
        count={totalPages}
        page={page}
        disabled={totalRecords === 0}
        boundaryCount={1}
        siblingCount={1}
        onChange={(_, nextPage) => onChange(nextPage)}
        getItemAriaLabel={(type, itemPage) => {
          if (type === "previous") return "Anterior";
          if (type === "next") return "Siguiente";
          if (type === "page") return `Página ${itemPage}`;

          return "Más páginas";
        }}
      />
    </footer>
  );
}
