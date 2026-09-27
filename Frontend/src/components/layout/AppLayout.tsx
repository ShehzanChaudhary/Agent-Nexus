import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  return (
    <div className="grain relative flex h-[100dvh] w-full overflow-hidden bg-base-950">
      <Sidebar />
      <main className="relative z-[1] flex-1 overflow-y-auto">
        <div className="mx-auto h-full max-w-[1400px] px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
