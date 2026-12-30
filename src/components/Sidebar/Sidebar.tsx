import { House, Users, LogOut, ShoppingBag } from "lucide-react";
import { Button } from "../Button";
import "./Sidebar.css";

const navigationItems = [
  {
    page: "home",
    label: "Inicio",
    Icon: House,
    permission: null,
  },
  {
    page: "users",
    label: "Usuarios",
    Icon: Users,
    permission: "Usuarios",
  },
] as const;

export type SidebarPage = (typeof navigationItems)[number]["page"];

type SidebarProps = {
  activePage: SidebarPage;
  permissions: readonly string[];
  onNavigate: (page: SidebarPage) => void;
  onLogout: () => void | Promise<void>;
};

export function Sidebar({ activePage, permissions, onNavigate, onLogout }: SidebarProps) {
  return (
    <aside id="app-sidebar" className="sidebar">
      <strong>
        <ShoppingBag />
        <span>SIVENT</span>
      </strong>

      {navigationItems
        .filter(({ permission }) => permission === null || permissions.includes(permission))
        .map(({ page, label, Icon }) => (
          <Button
            key={page}
            aria-label={label}
            title={label}
            aria-current={activePage === page}
            onClick={() => onNavigate(page)}
          >
            <Icon />
            <span>{label}</span>
          </Button>
        ))}

      <Button aria-label="Cerrar sesión" title="Cerrar sesión" onClick={onLogout}>
        <LogOut />
        <span>Cerrar sesión</span>
      </Button>
    </aside>
  );
}
