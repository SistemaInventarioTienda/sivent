import { House, Package, Users, Tags, Contact, LogOut, ShoppingBag } from "lucide-react";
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
  {
    page: "customers",
    label: "Clientes",
    Icon: Contact,
    permission: "Clientes",
  },
  {
    page: "products",
    label: "Productos",
    Icon: Package,
    permission: "Productos",
  },
  {
    page: "categories",
    label: "Categorías",
    Icon: Tags,
    permission: "Categorías",
  },
] as const;

export type SidebarPage = (typeof navigationItems)[number]["page"];

export function canAccessPage(page: SidebarPage, permissions: readonly string[]): boolean {
  return navigationItems.some(
    (item) =>
      item.page === page && (item.permission === null || permissions.includes(item.permission)),
  );
}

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
        .filter(({ page }) => canAccessPage(page, permissions))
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
