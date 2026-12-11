import { describe, expect, it } from 'vitest';
import { buildOrgTree, pathsToMatches } from './orgTree';

const nodes = [
  { id: '1', name: 'Ceo Person', title: 'CEO', managerId: null, directReportCount: 2 },
  { id: '2', name: 'Vp Engineering', title: 'VP', managerId: '1', directReportCount: 1 },
  { id: '3', name: 'Dev One', title: 'Engineer', managerId: '2', directReportCount: 0 },
  { id: '4', name: 'Hr Head', title: 'HR', managerId: '1', directReportCount: 0 },
  { id: '5', name: 'Orphan', title: 'Contractor', managerId: '99', directReportCount: 0 },
];

describe('orgTree', () => {
  it('builds a forest; unknown managers become roots', () => {
    const tree = buildOrgTree(nodes);
    expect(tree.map((n) => n.id).sort()).toEqual(['1', '5']);
    const ceo = tree.find((n) => n.id === '1')!;
    expect(ceo.children.map((c) => c.id)).toEqual(['2', '4']);
    expect(ceo.children[0].children[0].id).toBe('3');
  });

  it('returns ancestor ids of search matches', () => {
    expect([...pathsToMatches(nodes, 'dev')].sort()).toEqual(['1', '2']);
    expect(pathsToMatches(nodes, '').size).toBe(0);
  });
});
