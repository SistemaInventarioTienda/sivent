import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

export function separarNombre(completo: string) {
  const palabras = completo.trim().split(/\s+/).filter(Boolean);
  if (palabras.length < 3) return null;
  return {
    nombre: palabras.slice(0, -2).join(" "),
    primero: palabras[palabras.length - 2],
    segundo: palabras[palabras.length - 1],
  };
}

export function useConsultaHacienda(cedula: string) {
  const [resultado, setResultado] = useState<{ cedula: string; nombre?: string; error?: string }>();
  useEffect(() => {
    if (!/^\d{9}$/.test(cedula)) return;
    let vigente = true;
    const timer = setTimeout(() => {
      invoke<string>("consultar_identificacion", { identificacion: cedula })
        .then((nombre) => {
          if (vigente) setResultado({ cedula, nombre });
        })
        .catch(() => {
          if (vigente)
            setResultado({
              cedula,
              error: "No se pudo consultar Hacienda. Completa los datos manualmente.",
            });
        });
    }, 500);
    return () => {
      vigente = false;
      clearTimeout(timer);
    };
  }, [cedula]);
  return resultado?.cedula === cedula ? resultado : undefined;
}
