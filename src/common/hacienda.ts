import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

export function splitName(fullName: string) {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) return null;
  return {
    name: words.slice(0, -2).join(" "),
    first_surname: words[words.length - 2],
    second_surname: words[words.length - 1],
  };
}

export function useHaciendaLookup(identification: string) {
  const [result, setResult] = useState<{ identification: string; name?: string; error?: string }>();
  useEffect(() => {
    if (!/^\d{9}$/.test(identification)) return;
    let activeRequest = true;
    const timer = setTimeout(() => {
      invoke<string>("lookup_identification", { identification: identification })
        .then((name) => {
          if (activeRequest) setResult({ identification, name });
        })
        .catch(() => {
          if (activeRequest)
            setResult({
              identification,
              error: "No se pudo consultar Hacienda. Completa los datos manualmente.",
            });
        });
    }, 500);
    return () => {
      activeRequest = false;
      clearTimeout(timer);
    };
  }, [identification]);
  return result?.identification === identification ? result : undefined;
}
