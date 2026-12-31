import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../components/Button";
import { Page } from "../components/Page";
import { errorMessage } from "../common/errorMessage";
import { api, type Customer } from "./api";
import { CustomerTable } from "./CustomerTable";
import { Editor } from "./Editor";
import type { Selection } from "./types";
import "./Customers.css";

export default function Customers() {
  const [data, setData] = useState<Customer[]>();
  const [selection, open] = useState<Selection>();
  const [error, setError] = useState("");
  function load() {
    api
      .list()
      .then((rows) => {
        setError("");
        setData(rows);
      })
      .catch((e) => {
        setData(undefined);
        setError(errorMessage(e));
      });
  }
  useEffect(load, []);
  return (
    <Page
      title="Clientes"
      description="Datos de contacto y estado de los clientes"
      actions={
        <Button onClick={() => open({ action: "add" })}>
          <Plus size={20} aria-hidden="true" />
          Agregar Cliente
        </Button>
      }
    >
      {error ? (
        <div className="customer-error">
          <p role="alert">{error}</p>
          <Button onClick={load}>Reintentar</Button>
        </div>
      ) : !data ? (
        <p role="status">Cargando clientes…</p>
      ) : (
        <CustomerTable data={data} onAction={open} />
      )}
      {selection && (
        <Editor
          selection={selection}
          close={() => open(undefined)}
          onComplete={() => {
            open(undefined);
            load();
          }}
        />
      )}
    </Page>
  );
}
