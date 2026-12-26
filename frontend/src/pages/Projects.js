import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, useLocation } from "react-router-dom";
import API from "../utils/api";
import { matchesTechFilter, TechIcon } from "../utils/techIcons";
import { usePageMeta } from "../utils/seo";
import ProjectCard, {
  FeaturedProjectCard,
  ProjectListItem,
  ProjectViewToggle,
  useProjectViewMode,
  parseTechStack,
  selectFeaturedProject,
} from "../components/ProjectCard";
import ProjectDetailModal from "../components/ProjectDetailModal";
import GitHubShowcase from "../components/GitHubShowcase";
import "./Projects.css";

const Projects = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTech, setSelectedTech] = useState(searchParams.get("tech") || "");
  const [activeProject, setActiveProject] = useState(null);
  const [viewMode, setViewMode] = useProjectViewMode("grid");

  usePageMeta({
    title: "Projects | Firomsa Abdi",
    description: "Explore full-stack web applications, APIs, and creative projects built by Firomsa Abdi.",
    path: "/projects",
  });

  const fetchProjects = useCallback(async () => {
    try {
      const { data } = await API.get(`/projects?page=${page}&limit=9`);
      setProjects(data.data || []);
      setPagination(data.pagination || {});
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Support deep linking to /projects#github after projects finish loading
  useEffect(() => {
    if (!loading && location.hash === "#github") {
      const target = document.getElementById("github");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, location.hash]);

  const availableTechs = useMemo(() => {
    const set = new Set();
    projects.forEach((p) => {
      parseTechStack(p.tech_stack).forEach((tech) => set.add(tech));
    });
    return Array.from(set);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        !searchTerm ||
        project.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.tech_stack?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesTech = matchesTechFilter(project, selectedTech);
      return matchesSearch && matchesTech;
    });
  }, [projects, searchTerm, selectedTech]);

  // Show Featured/Spotlight banner only on unfiltered Page 1
  const { featured: featuredProject, isExplicit: isExplicitFeatured } = useMemo(() => {
    if (searchTerm || selectedTech || page !== 1) {
      return { featured: null, isExplicit: false };
    }
    return selectFeaturedProject(filteredProjects);
  }, [filteredProjects, searchTerm, selectedTech, page]);

  const galleryProjects = useMemo(() => {
    if (!featuredProject) return filteredProjects;
    return filteredProjects.filter((p) => p.id !== featuredProject.id);
  }, [filteredProjects, featuredProject]);

  const handleReactionUpdate = ({ project_id, reactions, viewer_reaction }) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === project_id ? { ...p, reactions, viewer_reaction } : p))
    );
    setActiveProject((prev) =>
      prev && prev.id === project_id ? { ...prev, reactions, viewer_reaction } : prev
    );
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="projects">
      <div className="pg-container">
        <div className="pg-header">
          <span className="section-badge">Portfolio Gallery</span>
          <h1>My Projects</h1>
          <p>
            A curated collection of full-stack web applications and creative builds. Select any project to inspect details, stack, and live links.
          </p>
        </div>

        <div className="projects-toolbar">
          <div className="projects-search">
            <input
              type="text"
              placeholder="Search projects by name, description, or tech..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              aria-label="Search projects"
            />
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="search-icon"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>

          {availableTechs.length > 0 && (
            <div className="projects-tech-filters" role="group" aria-label="Filter projects by technology">
              <button
                type="button"
                className={`tech-filter-chip ${selectedTech === "" ? "is-active" : ""}`}
                onClick={() => setSelectedTech("")}
              >
                All
              </button>
              {availableTechs.map((tech) => (
                <button
                  key={tech}
                  type="button"
                  className={`tech-filter-chip ${selectedTech === tech ? "is-active" : ""}`}
                  onClick={() => setSelectedTech(selectedTech === tech ? "" : tech)}
                >
                  <TechIcon name={tech} size={13} />
                  <span>{tech}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredProjects.length === 0 ? (
          <div className="pg-empty">
            <p>No projects found matching your search or filter.</p>
          </div>
        ) : (
          <>
            <div className="pg-view-bar">
              <span className="pg-view-count">
                Showing {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}
                {selectedTech ? ` matching "${selectedTech}"` : ""}
              </span>
              <ProjectViewToggle value={viewMode} onChange={setViewMode} />
            </div>

            {viewMode === "grid" && featuredProject && (
              <FeaturedProjectCard
                project={featuredProject}
                isExplicit={isExplicitFeatured}
                onSelect={setActiveProject}
                onReactionUpdate={handleReactionUpdate}
                activeFilter={selectedTech}
              />
            )}

            {viewMode === "grid" ? (
              galleryProjects.length > 0 && (
                <div className="pg-grid">
                  {galleryProjects.map((project, index) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      index={index}
                      onSelect={setActiveProject}
                      onReactionUpdate={handleReactionUpdate}
                      activeFilter={selectedTech}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="pg-list">
                {filteredProjects.map((project) => (
                  <ProjectListItem
                    key={project.id}
                    project={project}
                    onSelect={setActiveProject}
                    onReactionUpdate={handleReactionUpdate}
                    activeFilter={selectedTech}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {!searchTerm && !selectedTech && pagination.pages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </button>
            <span>
              Page {page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page === pagination.pages}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Separate GitHub-synchronized repository showcase */}
      <GitHubShowcase id="github" limit={24} />

      <ProjectDetailModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
        onReactionUpdate={handleReactionUpdate}
      />
    </div>
  );
};

export default Projects;
