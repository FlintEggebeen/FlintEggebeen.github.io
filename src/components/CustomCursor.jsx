import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";

/*
 * Eigen cursor: een rood stipje dat de muis volgt.
 * - Boven een link of knop: een rode ring.
 * - Boven een element met data-cursor="view" (bijv. projectkaarten): een gevulde cirkel met "Bekijk".
 * Alleen op apparaten met een echte muis; op touch blijft alles normaal.
 */
export default function CustomCursor() {
  const { t } = useLanguage();
  const dotRef = useRef(null);
  const [mode, setMode] = useState("default"); // default | link | view
  const [enabled] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );

  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pos = { tx: -100, ty: -100, x: -100, y: -100 };
    let raf = 0;
    let visible = false;

    document.documentElement.classList.add("custom-cursor");

    const tick = () => {
      raf = 0;
      // Bij "reduce motion" geen naloop, gewoon direct volgen
      const k = reduceMotion ? 1 : 0.25;
      pos.x += (pos.tx - pos.x) * k;
      pos.y += (pos.ty - pos.y) * k;
      dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      if (Math.abs(pos.tx - pos.x) > 0.1 || Math.abs(pos.ty - pos.y) > 0.1) raf = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      pos.tx = e.clientX;
      pos.ty = e.clientY;
      if (!visible) {
        visible = true;
        pos.x = pos.tx;
        pos.y = pos.ty;
        dot.style.opacity = "1";
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onOver = (e) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest('[data-cursor="view"]')) setMode("view");
      else if (el?.closest("a, button, [role='button'], label, summary")) setMode("link");
      else setMode("default");
    };

    const onLeaveWindow = (e) => {
      if (!e.relatedTarget) {
        visible = false;
        dot.style.opacity = "0";
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerout", onLeaveWindow, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("custom-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onLeaveWindow);
    };
  }, [enabled]);

  if (!enabled) return null;

  const sizes = {
    default: "w-2.5 h-2.5 bg-(--accent)",
    link: "w-10 h-10 border-2 border-(--accent) bg-transparent",
    view: "w-20 h-20 bg-(--accent)",
  };

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="fixed left-0 top-0 z-[9999] pointer-events-none opacity-0"
    >
      <div
        className={`rounded-full flex items-center justify-center transition-[width,height,background-color,border-color] duration-200 ease-out ${sizes[mode]}`}
      >
        {mode === "view" && (
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--accent-text)">{t("cursor.view")}</span>
        )}
      </div>
    </div>
  );
}
