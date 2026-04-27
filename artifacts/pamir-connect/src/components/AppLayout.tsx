import { ReactNode } from "react";
import { useLocation } from "wouter";
import { Home, Users, ShoppingBag, Car, MessageCircle, User, Search } from "lucide-react";

const navItems = [
  { path: "/", icon: Home, label: "Лента" },
  { path: "/search", icon: Search, label: "Поиск" },
  { path: "/groups", icon: Users, label: "Группы" },
  { path: "/shop", icon: ShoppingBag, label: "Магазин" },
  { path: "/rides", icon: Car, label: "Такси" },
  { path: "/messages", icon: MessageCircle, label: "Чат" },
  { path: "/profile", icon: User, label: "Профиль" },
];

const AppLayout = ({ children }: { children: ReactNode }) => {
  const [location, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-background pb-[60px]">
      {children}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-around px-1 py-1">
          {navItems.map(({ path, icon: Icon, label }) => {
            const isActive = path === "/" ? location === "/" : location.startsWith(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`flex flex-col items-center gap-0.5 px-1.5 py-1 transition-colors min-w-0 ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {isActive ? (
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary/15">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2.5} />
                  </div>
                ) : (
                  <Icon className="h-[20px] w-[20px]" strokeWidth={1.8} />
                )}
                <span className={`text-[9px] font-medium leading-none ${isActive ? "font-bold" : ""}`}>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default AppLayout;
