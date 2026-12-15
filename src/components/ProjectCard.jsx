import { Link } from "react-router-dom";
import { useTilt } from "../hooks/usePointerEffects";
import { useLanguage } from "../context/LanguageContext";

/*
 * Projectkaart in twee varianten:
 * - "featured": breed, afbeelding links en tekst rechts (op telefoon onder elkaar)
 * - standaard: afbeelding boven, tekst eronder
 */
export default function ProjectCard({ project, featured = false }) {
  const { t } = useLanguage();
  // Kaart kantelt licht in 3D mee met de muis
  const tiltRef = useTilt(featured ? 3 : 5);

  const meta = (
    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-(--muted)">
      {project.projectRole} <span className="text-(--stone)">·</span> {project.timeline}
    </p>
  );

  const tags = (
    <ul className="flex flex-wrap gap-1.5">
      {project.tags.map((tag) => (
        <li key={tag} className="tag">{tag}</li>
      ))}
    </ul>
  );

  return (
    <Link
      ref={tiltRef}
      to={`/projects/${project.id}`}
      className={`group relative block rounded-xl bg-(--surface) border border-(--bordercolor) overflow-hidden hover:border-(--stone)/60 transition-[border-color,box-shadow] duration-300 hover:shadow-lg ${
        featured ? "lg:grid lg:grid-cols-12" : "flex flex-col"
      }`}
    >
      {/* Afbeelding */}
      <div className={`relative overflow-hidden bg-(--bg) ${featured ? "aspect-[16/9] lg:aspect-auto lg:col-span-7 lg:min-h-[420px]" : "aspect-[4/3]"}`}>
        <img
          src={project.thumbnail}
          alt={project.title}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {/* Navy waas, zodat het label leesbaar blijft */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-(--bg)/70 via-transparent to-(--bg)/30" />
        {featured && (
          <span className="absolute top-4 right-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-(--text) bg-(--bg)/70 backdrop-blur-sm rounded px-2 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-(--accent)" aria-hidden="true" />
            {t("projects.featured")}
          </span>
        )}
        {/* Rode lijn die bij hover van links naar rechts loopt */}
        <span aria-hidden="true" className="absolute left-0 bottom-0 h-1 w-full bg-(--accent) origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out" />
      </div>

      {/* Tekst */}
      <div className={`flex flex-col gap-4 ${featured ? "p-6 md:p-10 lg:col-span-5 lg:justify-center" : "p-6 flex-1"}`}>
        {meta}
        <h3
          className={`font-bold uppercase leading-[0.95] text-(--text) transition-colors group-hover:text-(--accent-soft) ${
            featured ? "text-5xl md:text-6xl" : "text-3xl"
          }`}
          style={{ fontFamily: '"Oswald", var(--font-heading)' }}
        >
          {project.title}
        </h3>
        <p className={`text-(--muted) leading-relaxed ${featured ? "text-base" : "text-sm line-clamp-2"}`}>{project.tagline}</p>
        <div className={`flex items-end justify-between gap-4 ${featured ? "mt-2" : "mt-auto pt-2"}`}>
          {tags}
          {/* Pijl-knopje: vult zich rood bij hover */}
          <span
            aria-hidden="true"
            className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full border border-(--bordercolor) text-(--text) transition-colors duration-300 group-hover:bg-(--accent) group-hover:border-(--accent) group-hover:text-(--accent-text)"
          >
            <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
          </span>
        </div>
        <span className="sr-only">{t("projects.view")}</span>
      </div>
    </Link>
  );
}
