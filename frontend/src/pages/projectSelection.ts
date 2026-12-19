import type { Project } from '../types';

export const scenarioNames: Record<string, string> = {
  TRUCK: 'Truck', CONTAINER: 'Container', PALLET: 'Pallet', CUSTOM: 'Custom space',
};

export function filterProjects(projects: readonly Project[], search: string, scenario='', sort='recent') {
  const term = search.trim().toLocaleLowerCase();
  return projects.filter(project => (!scenario || scenario===project.scenario) && [project.name, scenarioNames[project.scenario] ?? project.scenario]
    .some(value => value.toLocaleLowerCase().includes(term)))
    .sort((a,b) => (
      sort==='az'||sort==='za'
        ? a.name.localeCompare(b.name,'en',{sensitivity:'base'})*(sort==='az'?1:-1)
        : (Date.parse(b.updatedAt)-Date.parse(a.updatedAt))*(sort==='oldest'?-1:1)
    ) || a.id.localeCompare(b.id,'en'));
}

export function selectedProject(visible: readonly Project[], selectedId: string | null) {
  return visible.find(project => project.id === selectedId) ?? visible[0];
}
