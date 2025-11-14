import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Bars3Icon, XMarkIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import Logo from "../assets/images/logo.webp";

const Header = ({ user, handleLogout }) => {
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileBranchAccordionOpen, setIsMobileBranchAccordionOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (user?.type === "firma" && user.companyId && token) {
      axios
        .get(`/api/branches/?company_id=${user.companyId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => setBranches(Array.isArray(res.data) ? res.data : []))
        .catch(() => setBranches([]));
    }
  }, [user]);

  const handleLogoutClick = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    localStorage.removeItem("userType");
    handleLogout();
    navigate("/home");
  };

  const handleLinkClick = (path) => {
    navigate(path);
    setIsMobileMenuOpen(false);
    setShowDropdown(false);
    setIsMobileBranchAccordionOpen(false);
  };

  const getNavLinks = (isMobile = false) => {
    const linkClass = isMobile
      ? "block w-full text-left px-4 py-3 text-lg font-medium text-gray-700 border-b border-gray-100 hover:bg-primary hover:text-white transition duration-300"
      : "text-primary hover:bg-primary/10 hover:text-primary px-3 py-2 rounded-lg transition duration-300 whitespace-nowrap text-sm font-medium";

    const logoutButtonClass = isMobile
      ? "block w-full text-left px-4 py-3 mt-4 bg-red-600 text-white rounded-lg shadow-md hover:bg-red-700 transition duration-300"
      : "bg-red-600 text-white px-4 py-2 rounded-lg shadow-md hover:bg-red-700 transition duration-300 whitespace-nowrap text-sm font-semibold";

    const regularButtonClass = isMobile
      ? "block w-full text-left px-4 py-3 mt-2 bg-accent text-white rounded-lg shadow-md hover:bg-primary transition duration-300"
      : "bg-accent text-white px-4 py-2 rounded-lg shadow-md hover:bg-primary transition duration-300 whitespace-nowrap text-sm font-semibold";

    if (!user) {
      return (
        <>
          <button onClick={() => handleLinkClick("/login")} className={regularButtonClass}>
            Giriş Yap
          </button>
          <button onClick={() => handleLinkClick("/register")} className={regularButtonClass}>
            Kayıt Ol
          </button>
        </>
      );
    }

    const userType =
      user.type === "companyUser"
        ? "companyUser"
        : user.type === "firma"
        ? "firma"
        : "bireysel";

    const commonLinks = [
      { path: "/dashboard", text: user.type === "firma" ? "Firma Özeti" : "Şube Özeti", userTypes: ["firma", "companyUser"] },
      { path: "/vehicles", text: "Araçlar", userTypes: ["firma", "companyUser"] },
      { path: "/insurances", text: "Sigortalar", userTypes: ["firma", "companyUser"] },
      { path: "/inspections", text: "Muayeneler", userTypes: ["firma", "companyUser"] },
      { path: "/maintenances", text: "Bakımlar", userTypes: ["firma", "companyUser"] },

      { path: "/my-vehicles", text: "Araçlarım", userTypes: ["bireysel"] },
      { path: "/insurance", text: "Sigortalarım", userTypes: ["bireysel"] },
      { path: "/my-inspections", text: "Muayenelerim", userTypes: ["bireysel"] },
      { path: "/my-maintenances", text: "Bakımlarım", userTypes: ["bireysel"] },
    ].filter((link) => !link.userTypes || link.userTypes.includes(userType));

    const links = commonLinks.map((link) => (
      <button key={link.path} onClick={() => handleLinkClick(link.path)} className={linkClass}>
        {link.text}
      </button>
    ));

    // --- YENİ: Görevler Menüsü (sadece firma veya müdür görür) ---
    const taskLink =
      (user.type === "firma" || (user.type === "companyUser" && user.role === "manager")) && (
        <button onClick={() => handleLinkClick("/tasks")} className={linkClass}>
          Görevler
        </button>
      );

    // --- MASAÜSTÜ DROPDOWN ---
    const branchDropdown =
      user.type === "firma" && !isMobile && (
        <div className="relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className={linkClass + " flex items-center gap-1"}
          >
            Şubeler
            <ChevronDownIcon
              className={`w-3 h-3 transition-transform ${
                showDropdown ? "rotate-180" : "rotate-0"
              }`}
            />
          </button>
          {showDropdown && (
            <div className="absolute bg-white border rounded-lg shadow-xl mt-2 right-0 md:left-0 w-52 z-20 origin-top-right">
              <button
                onClick={() => handleLinkClick("/add-branch")}
                className="block w-full text-left px-4 py-2 hover:bg-primary hover:text-white duration-500 text-sm"
              >
                + Şube Ekle
              </button>
              <button
                onClick={() => handleLinkClick("/add-staff")}
                className="block w-full text-left px-4 py-2 hover:bg-primary hover:text-white duration-500 text-sm"
              >
                + Personel Ekle
              </button>
              <button
                onClick={() => handleLinkClick("/staffs")}
                className="block w-full text-left px-4 py-2 hover:bg-primary hover:text-white duration-500 text-sm"
              >
                Personeller
              </button>
              <hr className="my-1" />
              <h3 className="text-center px-4 py-1 text-xs font-semibold text-gray-400 select-none">
                Şubeler
              </h3>
              {branches.length > 0 ? (
                branches.map((branch) => (
                  <button
                    key={branch.id}
                    onClick={() => handleLinkClick(`/subeler/${branch.id}`)}
                    className="block w-full text-left px-4 py-2 hover:bg-primary hover:text-white duration-500 text-sm"
                  >
                    {branch.name}
                  </button>
                ))
              ) : (
                <p className="px-4 py-2 text-gray-400 text-sm">Henüz şube yok</p>
              )}
            </div>
          )}
        </div>
      );

    // --- MOBİL AKORDİYON ---
    const branchMobileAccordion =
      user.type === "firma" && isMobile && (
        <div className="w-full">
          <button
            onClick={() =>
              setIsMobileBranchAccordionOpen(!isMobileBranchAccordionOpen)
            }
            className="flex justify-between items-center w-full text-left px-4 py-3 text-lg font-bold text-primary border-b border-gray-200"
          >
            <span>Şubeler & Yönetim</span>
            <ChevronDownIcon
              className={`w-5 h-5 transition-transform ${
                isMobileBranchAccordionOpen ? "rotate-180" : "rotate-0"
              }`}
            />
          </button>

          <div
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              isMobileBranchAccordionOpen ? "max-h-[500px]" : "max-h-0"
            }`}
          >
            <div className="bg-gray-50 border-b border-gray-100">
              <h4 className="px-4 pt-3 pb-1 text-sm font-semibold text-gray-500">
                Yönetim Fonksiyonları
              </h4>
              <button
                onClick={() => handleLinkClick("/add-branch")}
                className={linkClass + " !py-2 !px-6 !text-base"}
              >
                + Şube Ekle
              </button>
              <button
                onClick={() => handleLinkClick("/add-staff")}
                className={linkClass + " !py-2 !px-6 !text-base"}
              >
                + Personel Ekle
              </button>
              <button
                onClick={() => handleLinkClick("/staffs")}
                className={linkClass + " !py-2 !px-6 !text-base"}
              >
                Personeller
              </button>
            </div>

            <div className="bg-gray-50">
              <h4 className="px-4 pt-3 pb-1 text-sm font-semibold text-gray-500 border-t border-gray-100">
                Kayıtlı Şubeler
              </h4>
              {branches.length > 0 ? (
                branches.map((branch) => (
                  <button
                    key={branch.id}
                    onClick={() => handleLinkClick(`/subeler/${branch.id}`)}
                    className={linkClass + " !py-2 !px-6 !text-base"}
                  >
                    {branch.name}
                  </button>
                ))
              ) : (
                <p className="px-4 py-2 text-gray-400 text-sm">
                  Henüz şube yok
                </p>
              )}
            </div>
          </div>
        </div>
      );

    const profileAndLogout = (
      <>
        <button onClick={() => handleLinkClick("/profile")} className={linkClass}>
          Profilim
        </button>
        <button
          onClick={() => {
            handleLogoutClick();
            setIsMobileMenuOpen(false);
          }}
          className={logoutButtonClass}
        >
          Çıkış Yap
        </button>
      </>
    );

    return (
      <>
        {links}
        {taskLink}
        {branchDropdown}
        {branchMobileAccordion}
        {profileAndLogout}
      </>
    );
  };

  return (
    <header className="bg-white text-gray-800 p-4 shadow-xl border-b border-primary/10 sticky top-0 z-50">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center" onClick={() => setIsMobileMenuOpen(false)}>
          <img src={Logo} alt="Bilsoft Logo" className="h-9 md:h-12 hover:opacity-90 transition" />
        </Link>

        <nav className="hidden md:flex items-center gap-2 lg:gap-4">
          {getNavLinks(false)}
        </nav>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden text-primary p-2 focus:outline-none focus:ring-2 focus:ring-primary rounded-md transition duration-300 z-50"
          aria-label="Menü"
        >
          {isMobileMenuOpen ? (
            <XMarkIcon className="h-8 w-8 text-primary" />
          ) : (
            <Bars3Icon className="h-8 w-8 text-primary" />
          )}
        </button>
      </div>

      <div
        className={`md:hidden absolute left-0 w-full bg-white shadow-2xl overflow-hidden transform transition-all duration-500 ease-in-out ${
          isMobileMenuOpen
            ? "max-h-screen opacity-100 border-t border-gray-100 top-[73px] visible"
            : "max-h-0 opacity-0 top-[73px] invisible"
        }`}
        style={{ zIndex: 45 }}
      >
        <div className="p-4 flex flex-col space-y-1">{getNavLinks(true)}</div>
      </div>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-30 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </header>
  );
};

export default Header;
