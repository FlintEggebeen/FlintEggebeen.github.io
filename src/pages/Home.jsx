import { useState, useEffect, useRef } from "react";
import { siteConfig } from "../siteConfig";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useMagnetic } from "../hooks/usePointerEffects";
import PointCloudScan from "../components/PointCloudScan";
import projectData from "../data/projectdata.json";

// Kleine HUD-hoekjes (zoals de zoeker van een camera / headset)
function Corner({ className }) {
  return <span aria-hidden="true" className={`absolute w-5 h-5 border-(--stone)/70 ${className}`} />;
}

export default function Home() {
  const { lang, t } = useLanguage();
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");
  const [points, setPoints] = useState(0);
  const { zoneRef: magnetZone, targetRef: magnetTarget } = useMagnetic(0.2);
  const projects = projectData.projects;

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const locale = lang === "nl" ? "nl-NL" : "en-US";
      setTime(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }));
      setDate(now.toLocaleDateString(locale, { month: "short", day: "2-digit", year: "numeric" }).toUpperCase());
    };
    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  // Zwevende preview van een project die de muis volgt (alleen met een echte muis)
  const previewRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  useEffect(() => {
    const el = previewRef.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const pos = { tx: 0, ty: 0, x: 0, y: 0 };
    let raf = 0;
    const tick = () => {
      raf = 0;
      pos.x += (pos.tx - pos.x) * 0.18;
      pos.y += (pos.ty - pos.y) * 0.18;
      el.style.transform = `translate3d(${pos.x + 28}px, ${pos.y - 90}px, 0) rotate(-3deg)`;
      if (Math.abs(pos.tx - pos.x) > 0.3 || Math.abs(pos.ty - pos.y) > 0.3) raf = requestAnimationFrame(tick);
    };
    const onMove = (e) => {
      pos.tx = e.clientX;
      pos.ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <>
      {/* ---------- HERO: volumetrische scan ---------- */}
      <section className="relative isolate overflow-hidden h-svh min-h-[640px] bg-(--bg) text-(--text)">
        {/* Subtiel XR-raster op de achtergrond */}
        <div aria-hidden="true" className="xr-grid absolute inset-0 -z-20" />
        <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_70%_45%,rgba(99,156,197,0.18),transparent_60%)]" />

        <PointCloudScan src={siteConfig.heroImage} onReady={setPoints} className="absolute inset-0 -z-10 w-full h-full" />

        {/* HUD-kader rond de scan (desktop) */}
        <div aria-hidden="true" className="hidden lg:block absolute left-[52%] right-[5%] top-[16%] bottom-[18%] pointer-events-none select-none">
          <Corner className="top-0 left-0 border-t border-l" />
          <Corner className="top-0 right-0 border-t border-r" />
          <Corner className="bottom-0 left-0 border-b border-l" />
          <Corner className="bottom-0 right-0 border-b border-r" />
          <span className="absolute -top-6 left-0 font-mono text-[10px] tracking-[0.2em] text-(--stone)">SCAN_01 / VOLUMETRIC</span>
          <span className="absolute -top-6 right-0 flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-(--stone)">
            <span className="w-1.5 h-1.5 rounded-full bg-(--accent) animate-pulse" /> LIVE
          </span>
          <span className="absolute -bottom-6 left-0 font-mono text-[10px] tracking-[0.2em] text-(--stone)">
            {points ? `${points.toLocaleString("en-US")} PTS` : "LOADING…"}
          </span>
          <span className="absolute -bottom-6 right-0 font-mono text-[10px] tracking-[0.2em] text-(--stone)">DEPTH ● ON</span>
        </div>

        {/* Tekst: links op desktop, onderin op telefoon */}
        <div className="relative h-full pt-24 pb-8 px-6 md:px-12 lg:px-16 flex flex-col justify-end lg:justify-between lg:w-1/2">
          {/* Leesbaarheid op telefoon: verloop onder de tekst */}
          <div aria-hidden="true" className="lg:hidden absolute inset-x-0 bottom-0 h-[70%] -z-10 bg-gradient-to-t from-(--bg) via-(--bg)/90 to-transparent" />

          <p className="hidden lg:flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-(--stone)">
            <span className="w-1.5 h-1.5 rounded-full bg-(--accent)" aria-hidden="true" />
            {t("home.role")}
          </p>

          <div className="flex flex-col gap-7">
            <h1
              className="text-[clamp(3.6rem,15vw,5rem)] md:text-8xl xl:text-[9rem] font-bold uppercase leading-[0.82] tracking-tight select-none"
              style={{ fontFamily: '"Oswald", var(--font-heading)' }}
            >
              Flint<br />Eggebeen
            </h1>
            <p className="max-w-md text-sm md:text-base leading-relaxed text-(--muted)">{t("home.tagline")}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <span ref={magnetZone} className="inline-block p-3 -m-3">
                <Link
                  ref={magnetTarget}
                  to="/projects"
                  className="group/cta inline-flex items-center gap-2 whitespace-nowrap pl-5 pr-4 py-3 rounded-lg bg-(--accent) text-(--accent-text) font-bold uppercase tracking-wider text-xs hover:bg-(--accent-hover) transition-colors"
                >
                  <span>{t("home.cta.projects")}</span>
                  <span aria-hidden="true" className="group-hover/cta:translate-x-1 transition-transform duration-300">→</span>
                </Link>
              </span>
              <Link
                to="/over-mij"
                className="group/cta inline-flex items-center gap-2 min-h-11 whitespace-nowrap font-bold uppercase tracking-wider text-xs text-(--text) hover:text-(--stone) transition-colors"
              >
                <span>{t("home.cta.story")}</span>
                <span aria-hidden="true" className="group-hover/cta:translate-x-1 transition-transform duration-300">→</span>
              </Link>
            </div>
          </div>

          {/* Onderbalk */}
          <div className="mt-10 lg:mt-0 flex justify-between gap-4 pt-5 border-t border-(--text)/15 font-mono text-[10px] sm:text-xs uppercase tracking-widest text-(--muted) select-none">
            <span>{t("home.location")}</span>
            <span className="hidden sm:inline">{date}</span>
            <span className="tabular-nums">{time}</span>
          </div>
        </div>
      </section>

      {/* ---------- GESELECTEERD WERK ---------- */}
      <section className="px-6 md:px-12 lg:px-16 py-24 md:py-32 bg-(--bg)">
        <div className="flex items-end justify-between gap-6 mb-12">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-(--stone) mb-3">(01)</p>
            <h2 className="text-4xl md:text-5xl font-semibold">{t("home.work.title")}</h2>
          </div>
          <Link to="/projects" className="group/cta inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-(--muted) hover:text-(--text) transition-colors whitespace-nowrap">
            {t("home.work.all")}
            <span aria-hidden="true" className="group-hover/cta:translate-x-1 transition-transform duration-300">→</span>
          </Link>
        </div>

        <ul className="border-t border-(--bordercolor)" onMouseLeave={() => setHovered(null)}>
          {projects.map((p, i) => (
            <li key={p.id} className="border-b border-(--bordercolor)">
              <Link
                to={`/projects/${p.id}`}
                data-cursor="view"
                onMouseEnter={() => setHovered(p)}
                className="group grid grid-cols-[2.5rem_1fr] md:grid-cols-[4rem_1fr_auto] items-baseline gap-x-4 gap-y-2 py-7 md:py-9"
              >
                <span className="font-mono text-xs text-(--stone)">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3
                    className="text-4xl md:text-6xl font-bold uppercase leading-none transition-[color,transform] duration-300 group-hover:text-(--accent-soft) md:group-hover:translate-x-3"
                    style={{ fontFamily: '"Oswald", var(--font-heading)' }}
                  >
                    {p.title}
                  </h3>
                  <p className="mt-3 text-sm text-(--muted) max-w-xl">{p.tagline}</p>
                </div>
                <div className="col-start-2 md:col-start-3 flex flex-wrap md:flex-col md:items-end gap-2 font-mono text-[11px] uppercase tracking-widest text-(--muted)">
                  <span>{p.projectRole}</span>
                  <span>{p.timeline}</span>
                  <span className="text-(--stone)">{p.tags.join(" · ")}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* Zwevende preview (alleen desktop) */}
        <div
          ref={previewRef}
          aria-hidden="true"
          className={`hidden md:block fixed left-0 top-0 z-40 w-80 aspect-video rounded-md overflow-hidden pointer-events-none shadow-2xl transition-opacity duration-300 ${hovered ? "opacity-100" : "opacity-0"}`}
        >
          {projects.map((p) => (
            <img
              key={p.id}
              src={p.thumbnail}
              alt=""
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${hovered?.id === p.id ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
      </section>

      {/* ---------- CONTACT ---------- */}
      <section className="relative overflow-hidden px-6 md:px-12 lg:px-16 py-24 md:py-32 bg-(--surface) border-t border-(--bordercolor)">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-(--stone) mb-6">(02)</p>
        <h2
          className="text-6xl md:text-8xl xl:text-9xl font-bold uppercase leading-[0.85] max-w-5xl"
          style={{ fontFamily: '"Oswald", var(--font-heading)' }}
        >
          {t("home.contact.title")}
        </h2>
        <div className="mt-10 flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
          <a
            href={`mailto:${siteConfig.socials.email}`}
            className="text-lg md:text-2xl font-medium underline decoration-(--accent) decoration-2 underline-offset-8 hover:text-(--accent-soft) transition-colors break-all"
          >
            {siteConfig.socials.email}
          </a>
          <Link
            to="/contact"
            className="group/cta inline-flex self-start items-center gap-2 whitespace-nowrap pl-5 pr-4 py-3 rounded-lg bg-(--accent) text-(--accent-text) font-bold uppercase tracking-wider text-xs hover:bg-(--accent-hover) transition-colors"
          >
            <span>{t("home.cta.contact")}</span>
            <span aria-hidden="true" className="group-hover/cta:translate-x-1 transition-transform duration-300">→</span>
          </Link>
        </div>
      </section>
    </>
  );
}
