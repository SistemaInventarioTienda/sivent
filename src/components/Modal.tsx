import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import "./Modal.css";

export function Modal({
  title,
  onClose,
  children,
  fullWidth,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  fullWidth?: boolean;
}) {
  return (
    <Dialog open fullWidth={fullWidth} maxWidth="sm" onClose={onClose}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{children}</DialogContent>
    </Dialog>
  );
}
