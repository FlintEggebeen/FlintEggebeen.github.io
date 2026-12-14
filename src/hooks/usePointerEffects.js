import { useEffect, useRef } from "react";

// Effecten alleen op apparaten met een echte muis, en niet bij "reduce motion"
const canAnimate = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Magnetische knop: het element trekt een stukje naar de muis toe en veert terug.
 * Zet `zoneRef` op een iets grotere wrapper (het "magnetische veld") en `targetRef` op de knop.
 */
export function useMagnetic(strength = 0.3) {
  const zoneRef = useRef(null);
  const targetRef = useRef(null);

  useEffect(() => {
    const zone = zoneRef.current;
    const target = targetRef.current;
    if (!zone || !target || !canAnimate()) return;

    target.style.transition = "transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)";

    const onMove = (e) => {
      const r = target.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      target.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
    };
    const onLeave = () => {
      target.style.transform = "";
    };

    zone.addEventListener("mousemove", onMove);
    zone.addEventListener("mouseleave", onLeave);
    return () => {
      zone.removeEventListener("mousemove", onMove);
      zone.removeEventListener("mouseleave", onLeave);
    };
  }, [strength]);

  return { zoneRef, targetRef };
}

/** Tilt-kaart: de kaart kantelt in 3D mee met de muis. */
export function useTilt(maxDeg = 7) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !canAnimate()) return;

    el.style.transition = "transform 0.25s ease-out, border-color 0.3s ease, box-shadow 0.3s ease";
    el.style.transformStyle = "preserve-3d";

    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${-py * maxDeg}deg) rotateY(${px * maxDeg}deg)`;
    };
    const onLeave = () => {
      el.style.transform = "";
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [maxDeg]);

  return ref;
}
