import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useQuery } from '@apollo/client';
import { Box, Button, Card, Chip, IconButton, Link, Stack, TextField, Typography } from '@mui/material';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { OrganizationChartQuery } from '@/graphql/queries/employees';
import { PageHeader } from '@/components/common/PageHeader';
import { CardSkeleton, ErrorState } from '@/components/common/States';
import { PersonAvatar } from '@/components/common/PersonAvatar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { buildOrgTree, pathsToMatches, type OrgTreeNode } from './orgTree';

function OrgNode({
  node,
  expanded,
  toggle,
  highlight,
  level,
}: {
  node: OrgTreeNode;
  expanded: Set<string>;
  toggle: (id: string) => void;
  highlight: string;
  level: number;
}) {
  const open = expanded.has(node.id);
  const match =
    highlight &&
    (node.name.toLowerCase().includes(highlight) || node.title?.toLowerCase().includes(highlight));
  return (
    <Box
      component="li"
      role="treeitem"
      aria-expanded={node.children.length ? open : undefined}
      aria-level={level}
      sx={{ listStyle: 'none' }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: 'center',
          p: 1,
          my: 0.5,
          borderRadius: 2,
          border: 1,
          borderColor: match ? 'primary.main' : 'divider',
          bgcolor: match ? 'action.selected' : 'background.paper',
          maxWidth: 520,
        }}
      >
        {node.children.length > 0 ? (
          <IconButton
            size="small"
            onClick={() => toggle(node.id)}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${node.name}'s team`}
          >
            {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </IconButton>
        ) : (
          <Box sx={{ width: 34 }} />
        )}
        <PersonAvatar name={node.name} size={36} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Link
            component={RouterLink}
            to={`/employees/${node.id}`}
            sx={{ fontWeight: 600 }}
            underline="hover"
          >
            {node.name}
          </Link>
          <Typography variant="body2" color="text.secondary" noWrap>
            {node.title ?? '—'} · {node.department ?? '—'}
          </Typography>
        </Box>
        {node.children.length > 0 && <Chip size="small" label={`${node.children.length} reports`} />}
      </Stack>
      {open && node.children.length > 0 && (
        <Box
          component="ul"
          role="group"
          sx={{ pl: { xs: 2, sm: 4 }, ml: 2, borderLeft: 1, borderColor: 'divider', my: 0 }}
        >
          {node.children.map((child) => (
            <OrgNode
              key={child.id}
              node={child}
              expanded={expanded}
              toggle={toggle}
              highlight={highlight}
              level={level + 1}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}

export default function OrgChartPage() {
  const { data, loading, error, refetch } = useQuery(OrganizationChartQuery);
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim().toLowerCase());
  const nodes = useMemo(() => data?.organizationChart ?? [], [data]);
  const tree = useMemo(() => buildOrgTree(nodes), [nodes]);
  const [manual, setManual] = useState<Set<string> | null>(null);

  const expanded = useMemo(() => {
    const base = manual ?? new Set(tree.map((r) => r.id));
    const paths = pathsToMatches(nodes, term);
    return new Set([...base, ...paths]);
  }, [manual, tree, nodes, term]);

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setManual(next);
  };

  return (
    <>
      <PageHeader
        title="Organization chart"
        subtitle={`${nodes.length} people in your visible organization`}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Organization chart' }]}
        actions={
          <>
            <Button
              variant="outlined"
              onClick={() =>
                setManual(new Set(nodes.filter((n) => n.directReportCount > 0).map((n) => n.id)))
              }
            >
              Expand all
            </Button>
            <Button variant="outlined" onClick={() => setManual(new Set())}>
              Collapse all
            </Button>
          </>
        }
      />
      <Card sx={{ p: 2, mb: 2 }}>
        <TextField
          label="Find a person or title"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ maxWidth: 420 }}
        />
      </Card>
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {loading && !data ? (
        <CardSkeleton height={400} />
      ) : (
        <Card sx={{ p: 2, overflowX: 'auto' }}>
          <Box component="ul" role="tree" aria-label="Organization chart" sx={{ p: 0, m: 0 }}>
            {tree.map((root) => (
              <OrgNode
                key={root.id}
                node={root}
                expanded={expanded}
                toggle={toggle}
                highlight={term}
                level={1}
              />
            ))}
          </Box>
        </Card>
      )}
    </>
  );
}
