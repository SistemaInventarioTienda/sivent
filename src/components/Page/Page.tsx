import { useId, type ReactNode } from "react";
import "./Page.css";

type PageProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function Page({ title, description, actions, children }: PageProps) {
  const titleId = useId();

  return (
    <section className="card page" aria-labelledby={titleId}>
      <div className="page-header">
        <div>
          <h1 id={titleId}>{title}</h1>
          {description && <p className="page-description">{description}</p>}
        </div>

        {actions && <div className="page-actions">{actions}</div>}
      </div>

      {children}
    </section>
  );
}
