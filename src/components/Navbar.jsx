import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BellIcon,
  MagnifyingGlassIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  Bars3Icon,
} from "@heroicons/react/24/outline";
import { Menu, Transition } from "@headlessui/react";
import { Fragment } from "react";
import useStore from "../store/useStore";
import { motion } from "framer-motion";

const pageNames = {
  "/": "Dashboard",
  "/courses": "Courses",
  "/predictions": "Predictions",
  "/upload": "Upload Questions",
  "/analytics": "Analytics",
  "/questions": "Question Bank",
};

const Navbar = () => {
  const { user, logout, toggleSidebar } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const currentPage = pageNames[location.pathname] || "Dashboard";

  return (
    <header className="h-16 bg-white/80 backdrop-blur-lg border-b border-gray-100 flex items-center justify-between px-4 md:px-6 sticky top-0 z-40">
      {/* Hamburger — mobile only */}
      <button
        onClick={toggleSidebar}
        className="md:hidden p-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-500 mr-2"
        aria-label="Open menu"
      >
        <Bars3Icon className="w-6 h-6" />
      </button>

      {/* Page Title & Breadcrumb */}
      <div>
        <motion.h1
          key={currentPage}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xl font-semibold text-primary-dark"
        >
          {currentPage}
        </motion.h1>
        <p className="text-sm text-gray-500">
          Welcome back, {user?.name?.split(" ")[0] || "User"}
        </p>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 w-64 bg-gray-50 rounded-xl border border-gray-100 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all text-sm"
          />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-xl hover:bg-gray-50 transition-colors">
          <BellIcon className="w-6 h-6 text-gray-500" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-accent rounded-full"></span>
        </button>

        {/* Profile Dropdown */}
        <Menu as="div" className="relative">
          <Menu.Button className="flex items-center gap-2 p-2 rounded-xl hover:bg-gray-50 transition-colors">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-secondary-dark flex items-center justify-center text-white text-sm font-medium">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span className="hidden md:block text-sm font-medium text-gray-700">
              {user?.name?.split(" ")[0] || "User"}
            </span>
          </Menu.Button>

          <Transition
            as={Fragment}
            enter="transition ease-out duration-200"
            enterFrom="transform opacity-0 scale-95"
            enterTo="transform opacity-100 scale-100"
            leave="transition ease-in duration-150"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-95"
          >
            <Menu.Items className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg ring-1 ring-black/5 focus:outline-none overflow-hidden">
              <div className="p-3 border-b border-gray-100">
                <p className="text-sm font-medium text-gray-900">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>

              <div className="p-2">
                <Menu.Item>
                  {({ active }) => (
                    <button
                      className={`${
                        active ? "bg-gray-50" : ""
                      } flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 rounded-lg transition-colors`}
                    >
                      <UserCircleIcon className="w-5 h-5" />
                      Profile
                    </button>
                  )}
                </Menu.Item>
                <Menu.Item>
                  {({ active }) => (
                    <button
                      className={`${
                        active ? "bg-gray-50" : ""
                      } flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 rounded-lg transition-colors`}
                    >
                      <Cog6ToothIcon className="w-5 h-5" />
                      Settings
                    </button>
                  )}
                </Menu.Item>
              </div>

              <div className="p-2 border-t border-gray-100">
                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={handleLogout}
                      className={`${
                        active ? "bg-red-50" : ""
                      } flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 rounded-lg transition-colors`}
                    >
                      <ArrowRightOnRectangleIcon className="w-5 h-5" />
                      Logout
                    </button>
                  )}
                </Menu.Item>
              </div>
            </Menu.Items>
          </Transition>
        </Menu>
      </div>
    </header>
  );
};

export default Navbar;
