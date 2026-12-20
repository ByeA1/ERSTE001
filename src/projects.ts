import registry from '../content/projects.json' with { type: 'json' };

export interface ProjectDefinition {
  id: string;
  collectionId?: string;
  number: string;
  title: string;
  period?: string;
  page: string | null;
  archivePage?: string;
  shortcut?: boolean;
  externalUrl?: string;
  cover?: string;
  /** Normalized source crop, including silhouette and contact shadow. */
  coverFrame?: { x: number; y: number; width: number; height: number };
  preview?: string;
  subtitle?: string;
  subtitleZh?: string;
  status?: string;
  summary?: string;
  summaryEn?: string;
  navigationTheme?: 'light' | 'dark';
  navigationAccent?: string;
  releaseOnClose?: boolean;
}

export const projects: ProjectDefinition[] = registry.projects.map(project => ({
  ...project,
  navigationTheme: project.navigationTheme === 'dark' ? 'dark' : 'light',
}));
export const featuredProjectId = registry.featuredProject;
export function getProject(id?: string) {
  return projects.find(project => project.id === id);
}
