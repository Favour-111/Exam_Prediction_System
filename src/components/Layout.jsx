import { Outlet } from "react-router-dom";
import { useEffect } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import useStore from "../store/useStore";
import { motion } from "framer-motion";

const Layout = () => {
  const { sidebarOpen, setSidebarOpen } = useStore();

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncSidebarForViewport = (event = mediaQuery) => {
      setSidebarOpen(!event.matches);
    };

    syncSidebarForViewport();
    mediaQuery.addEventListener("change", syncSidebarForViewport);

    return () => {
      mediaQuery.removeEventListener("change", syncSidebarForViewport);
    };
  }, [setSidebarOpen]);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarOpen ? "md:ml-64" : "md:ml-20"
        }`}
      >
        {/* Top Navbar */}
        <Navbar />

        {/* Page Content */}
        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex-1 overflow-y-auto p-6"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
};

export default Layout;
