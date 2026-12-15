import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";

export default function Header() {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isAtTop, setIsAtTop] = useState(window.scrollY < 20);
  const { lang, toggleLang, t } = useLanguage();

  const isHome = location.pathname === "/";

  // Helper functie om te checken of een link actief is
  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname === "";
    }
    return location.pathname.startsWith(path);
  };

  // Scroll naar boven bij navigatie
  const scrollToTop = () => {
    window.scrollTo(0, 0);
  };

  // Hide/show header op scroll
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsAtTop(currentScrollY < 20);

      if (currentScrollY < lastScrollY) {
        setIsVisible(true); // omhoog scrollen
      } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false); // omlaag scrollen (en meer dan 100px)
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  // Rustige tekstlinks; actief = witte tekst met een rood puntje (min. 44px hoog voor touch)
  const linkClass = (path) =>
    `relative inline-flex items-center min-h-11 px-1 whitespace-nowrap text-sm font-medium transition-colors ${
      isActive(path) ? "text-(--text)" : "text-(--muted) hover:text-(--text)"
    }`;

  const activeDot = (path) =>
    isActive(path) ? (
      <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 bottom-1 w-1 h-1 rounded-full bg-(--accent)" />
    ) : null;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      } ${isHome && isAtTop ? "bg-transparent border-b border-transparent" : "bg-(--bg) border-b border-(--bordercolor)"}`}
    >
      <nav className="px-4 sm:px-5 md:px-10 xl:px-14 py-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* Logo: rood vierkantje + naam (naam alleen zichtbaar vanaf sm) */}
        <Link
          to="/"
          onClick={scrollToTop}
          aria-label="Flint Eggebeen — Home"
          className="flex items-center gap-2.5 min-h-11 min-w-11 text-(--text) hover:opacity-80 transition-opacity"
        >
          <span aria-hidden="true" className="w-3.5 h-3.5 bg-(--accent) rounded-[2px]" />
          <span className="hidden sm:inline text-sm font-semibold tracking-tight">Flint Eggebeen</span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-5">
          <Link to="/" onClick={scrollToTop} className={`${linkClass("/")} max-md:hidden`}>
            {t("nav.home")}
            {activeDot("/")}
          </Link>
          <Link to="/over-mij" onClick={scrollToTop} className={linkClass("/over-mij")}>
            {t("nav.about")}
            {activeDot("/over-mij")}
          </Link>
          <Link to="/projects" onClick={scrollToTop} className={linkClass("/projects")}>
            {t("nav.projects")}
            {activeDot("/projects")}
          </Link>

          {/* Contact als lichte pill (Danish Qamar-stijl) */}
          <Link
            to="/contact"
            onClick={scrollToTop}
            className={`inline-flex items-center min-h-11 px-3 sm:px-4 rounded-md text-sm font-semibold transition-colors ${
              isActive("/contact") ? "bg-(--accent) text-(--accent-text)" : "bg-(--text) text-(--bg) hover:bg-white"
            }`}
          >
            {t("nav.contact")}
          </Link>

          {/* Taalwissel knop */}
          <button
            onClick={toggleLang}
            className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-md border border-(--bordercolor) font-mono text-xs tracking-widest text-(--muted) hover:text-(--text) hover:border-(--stone) transition-colors select-none"
            title={lang === "nl" ? "Switch to English" : "Schakel naar Nederlands"}
          >
            {lang === "nl" ? "EN" : "NL"}
          </button>
        </div>
      </nav>
    </header>
  );
}
