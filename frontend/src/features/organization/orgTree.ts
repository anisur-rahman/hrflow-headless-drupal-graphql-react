export interface OrgNodeInput {
  id: string;
  name: string;
  title?: string | null;
  department?: string | null;
  managerId?: string | null;
  directReportCount: number;
}

export interface OrgTreeNode extends OrgNodeInput {
  children: OrgTreeNode[];
}

/** Builds a forest from a flat list (nodes whose manager is unknown become roots). */
export function buildOrgTree(nodes: OrgNodeInput[]): OrgTreeNode[] {
  const byId = new Map<string, OrgTreeNode>();
  nodes.forEach((n) => byId.set(n.id, { ...n, children: [] }));
  const roots: OrgTreeNode[] = [];
  byId.forEach((node) => {
    const parent = node.managerId ? byId.get(node.managerId) : undefined;
    if (parent && parent.id !== node.id) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sort = (list: OrgTreeNode[]) => {
    list.sort((a, b) => b.children.length - a.children.length || a.name.localeCompare(b.name));
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

/** Ids of all ancestors of the nodes matching a search term. */
export function pathsToMatches(nodes: OrgNodeInput[], term: string): Set<string> {
  const needle = term.trim().toLowerCase();
  const result = new Set<string>();
  if (!needle) return result;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  nodes
    .filter((n) => n.name.toLowerCase().includes(needle) || n.title?.toLowerCase().includes(needle))
    .forEach((match) => {
      let current = match.managerId ? byId.get(match.managerId) : undefined;
      const seen = new Set<string>();
      while (current && !seen.has(current.id)) {
        seen.add(current.id);
        result.add(current.id);
        current = current.managerId ? byId.get(current.managerId) : undefined;
      }
    });
  return result;
}
