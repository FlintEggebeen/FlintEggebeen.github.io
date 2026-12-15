import { useState, useMemo } from "react";
import ProjectCard from "../components/ProjectCard";
import projectData from "../data/projectdata.json";
import { useLanguage } from "../context/LanguageContext";

export default function Projects() {
  const { t } = useLanguage();
  const projects = projectData.projects;
  const [selectedTags, setSelectedTags] = useState([]);

  // Alle unieke tags, met hoeveel projecten ze hebben
  const tagCounts = useMemo(() => {
    const counts = {};
    projects.forEach((p) => p.tags.forEach((tag) => (counts[tag] = (counts[tag] || 0) + 1)));
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
  }, [projects]);

  // Projecten die alle gekozen tags hebben
  const filteredProjects = useMemo(() => {
    if (selectedTags.length === 0) return projects;
    return projects.filter((p) => selectedTags.every((tag) => p.tags.includes(tag)));
  }, [projects, selectedTags]);

  const toggleTag = (tag) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  const chip = (active) =>
    `inline-flex items-center gap-2 min-h-11 px-4 rounded-full border font-mono text-xs uppercase tracking-widest transition-colors ${
      active
        ? "bg-(--accent) border-(--accent) text-(--accent-text)"
        : "border-(--bordercolor) text-(--muted) hover:border-(--stone) hover:text-(--text)"
    }`;

  // Uitgelicht: het project met "featured": true in projectdata.json (anders het eerste)
  const featured = filteredProjects.find((p) => p.featured) ?? filteredProjects[0];
  const rest = filteredProjects.filter((p) => p !== featured);

  return (
    <div className="bg-(--bg)">
      {/* Kop met een rustig stippenpatroon (knipoog naar de homepage) */}
      <header className="relative overflow-hidden pt-32 pb-12 px-6 md:px-12 lg:px-16 border-b border-(--bordercolor)">
        <div aria-hidden="true" className="dot-pattern absolute inset-0 -z-0 pointer-events-none" />
        <div className="relative">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-(--stone) mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-(--accent)" aria-hidden="true" />
            Unity · C# · VR
          </p>
          <h1
            className="text-6xl md:text-8xl xl:text-9xl font-bold uppercase leading-[0.85] text-(--text)"
            style={{ fontFamily: '"Oswald", var(--font-heading)' }}
          >
            {t("projects.title")}
            <sup className="ml-3 align-top font-mono text-base md:text-xl font-normal tracking-widest text-(--stone)">
              ({String(projects.length).padStart(2, "0")})
            </sup>
          </h1>

          {/* Filters */}
          <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Filter">
            <button type="button" onClick={() => setSelectedTags([])} className={chip(selectedTags.length === 0)} aria-pressed={selectedTags.length === 0}>
              {t("projects.all")}
              <span className="opacity-70">{projects.length}</span>
            </button>
            {tagCounts.map(([tag, count]) => (
              <button key={tag} type="button" onClick={() => toggleTag(tag)} className={chip(selectedTags.includes(tag))} aria-pressed={selectedTags.includes(tag)}>
                {tag}
                <span className="opacity-70">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="px-6 md:px-12 lg:px-16 py-12 md:py-16">
        {filteredProjects.length === 0 ? (
          <p className="py-16 text-center text-lg text-(--muted)">{t("projects.empty")}</p>
        ) : (
          <div className="flex flex-col gap-6 md:gap-8">
            {/* Uitgelicht project, groot */}
            <ProjectCard project={featured} featured />

            {/* De rest in een raster */}
            {rest.length > 0 && (
              <div className="grid gap-6 md:gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
