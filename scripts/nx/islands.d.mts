/** Files outside `dir` that its files reach through their imports, relative to the subject. */
export function reachedFrom(dir: string, root: string, known?: Map<string, string[]>): string[];
export const name: string;
export const createNodes: readonly [
  pattern: string,
  find: (files: readonly string[], options: unknown, context: { workspaceRoot: string }) => [string, { projects: Record<string, { name: string; root: string; tags: string[]; targets: Record<string, object> }> }][],
];
