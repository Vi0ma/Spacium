import type { Project } from '../types';

export const scenarioNames: Record<string, string> = {
  TRUCK: 'Truck', CONTAINER: 'Container', PALLET: 'Pallet', CUSTOM: 'Custom space',
};

export function filterProjects(projects: readonly Project[], search: string) {
  const term = search.trim().toLocaleLowerCase();
  return projects.filter(project => [project.name, scenarioNames[project.scenario] ?? project.scenario]
    .some(value => value.toLocaleLowerCase().includes(term)))
    .sort((a,b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function selectedProject(visible: readonly Project[], selectedId: string | null) {
  return visible.find(project => project.id === selectedId) ?? visible[0];
}
