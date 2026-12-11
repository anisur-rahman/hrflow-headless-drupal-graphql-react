import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { Download, History, Plus, Upload } from 'lucide-react';
import { DocumentsQuery, DocumentVersionsQuery } from '@/graphql/queries/documents';
import { CreateDocumentMutation, UpdateDocumentMutation } from '@/graphql/mutations';
import type { DocumentAccess, DocumentCategory, DocumentFieldsFragment } from '@/graphql/generated/graphql';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { ErrorState } from '@/components/common/States';
import { FileUpload } from '@/components/upload/FileUpload';
import { Can } from '@/features/auth/Can';
import { useAuth } from '@/features/auth/useAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { UploadedFile } from '@/services/upload';
import { formatBytes, formatDate, formatDateTime, humanize } from '@/utils/format';
import { errorMessage } from '@/utils/errors';
import { P } from '@/utils/permissions';
import { toast } from '@/stores/toastStore';

const CATEGORIES: DocumentCategory[] = [
  'POLICY',
  'CONTRACT',
  'PAYSLIP',
  'TAX',
  'CERTIFICATION',
  'IDENTIFICATION',
  'OTHER',
];
const ACCESS: DocumentAccess[] = ['ALL_EMPLOYEES', 'MANAGERS', 'EMPLOYEE_AND_HR', 'HR_ONLY'];

function UploadDialog({
  document,
  onClose,
}: {
  document: DocumentFieldsFragment | 'new';
  onClose: () => void;
}) {
  const editing = document === 'new' ? null : document;
  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [category, setCategory] = useState<DocumentCategory>(editing?.category ?? 'POLICY');
  const [accessLevel, setAccessLevel] = useState<DocumentAccess>(editing?.accessLevel ?? 'ALL_EMPLOYEES');
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [log, setLog] = useState('');
  const [create, createState] = useMutation(CreateDocumentMutation, { refetchQueries: ['Documents'] });
  const [update, updateState] = useMutation(UpdateDocumentMutation, { refetchQueries: ['Documents'] });
  const valid = title.trim() && (editing || file);

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="doc-title">
      <DialogTitle id="doc-title">
        {editing ? `New version of ${editing.title}` : 'Upload document'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField
            label="Description"
            multiline
            minRows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {!editing && (
            <TextField
              select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            >
              {CATEGORIES.map((c) => (
                <MenuItem key={c} value={c}>
                  {humanize(c)}
                </MenuItem>
              ))}
            </TextField>
          )}
          <TextField
            select
            label="Who can access"
            value={accessLevel}
            onChange={(e) => setAccessLevel(e.target.value as DocumentAccess)}
          >
            {ACCESS.map((a) => (
              <MenuItem key={a} value={a}>
                {humanize(a)}
              </MenuItem>
            ))}
          </TextField>
          <FileUpload
            label={editing ? 'New file version (optional)' : 'File'}
            value={file}
            onChange={setFile}
            required={!editing}
          />
          {editing && <TextField label="Change note" value={log} onChange={(e) => setLog(e.target.value)} />}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!valid || createState.loading || updateState.loading}
          onClick={async () => {
            try {
              if (editing) {
                await update({
                  variables: {
                    id: editing.id,
                    input: { title, description, accessLevel, fileId: file?.id ?? null, log },
                  },
                });
              } else if (file) {
                await create({
                  variables: { input: { title, description, category, accessLevel, fileId: file.id } },
                });
              }
              toast.success('Document saved.');
              onClose();
            } catch (e) {
              toast.error(errorMessage(e));
            }
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function VersionsDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, loading } = useQuery(DocumentVersionsQuery, { variables: { id } });
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="ver-title">
      <DialogTitle id="ver-title">
        Version history{data?.document ? ` – ${data.document.title}` : ''}
      </DialogTitle>
      <DialogContent>
        {loading ? (
          'Loading…'
        ) : (
          <List>
            {data?.document?.versions.map((v) => (
              <ListItem
                key={v.revisionId}
                divider
                secondaryAction={
                  <Button
                    href={v.downloadUrl}
                    size="small"
                    startIcon={<Download size={14} />}
                    aria-label={`Download version ${v.version}`}
                  >
                    Download
                  </Button>
                }
              >
                <ListItemText
                  primary={`Version ${v.version} · ${v.fileName}`}
                  secondary={`${formatDateTime(v.createdAt)} · ${v.author ?? 'System'}${v.log ? ` · ${v.log}` : ''}`}
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function DocumentsPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<DocumentCategory | ''>('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<DocumentFieldsFragment | 'new' | null>(null);
  const [versionsOf, setVersionsOf] = useState<string | null>(null);
  const term = useDebouncedValue(search);
  const { data, loading, error, refetch } = useQuery(DocumentsQuery, {
    variables: {
      filter: { search: term || undefined, category: category || undefined },
      offset: page * 25,
      limit: 25,
    },
  });
  const manage = can(P.manageDocuments);

  const columns = useMemo<ColumnDef<DocumentFieldsFragment, unknown>[]>(
    () => [
      {
        header: 'Document',
        cell: ({ row }) => (
          <Box>
            <Link href={row.original.downloadUrl} sx={{ fontWeight: 600 }} underline="hover">
              {row.original.title}
            </Link>
            <Box sx={{ color: 'text.secondary', fontSize: 12 }}>
              {row.original.fileName} · {formatBytes(row.original.fileSize)}
            </Box>
          </Box>
        ),
      },
      { header: 'Category', cell: ({ row }) => humanize(row.original.category) },
      { header: 'Employee', cell: ({ row }) => row.original.employee?.fullName ?? 'Company-wide' },
      { header: 'Access', cell: ({ row }) => humanize(row.original.accessLevel) },
      { header: 'Version', cell: ({ row }) => `v${row.original.version}` },
      { header: 'Updated', cell: ({ row }) => formatDate(row.original.updatedAt) },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Stack direction="row" spacing={0.5}>
            <Button
              size="small"
              href={row.original.downloadUrl}
              startIcon={<Download size={14} />}
              aria-label={`Download ${row.original.title}`}
            >
              Download
            </Button>
            <Button
              size="small"
              startIcon={<History size={14} />}
              onClick={() => setVersionsOf(row.original.id)}
              aria-label={`Versions of ${row.original.title}`}
            >
              Versions
            </Button>
            {manage && (
              <Button
                size="small"
                startIcon={<Upload size={14} />}
                onClick={() => setEditing(row.original)}
                aria-label={`Update ${row.original.title}`}
              >
                Update
              </Button>
            )}
          </Stack>
        ),
      },
    ],
    [manage],
  );

  return (
    <>
      <PageHeader
        title="Documents"
        subtitle="Policies and personal HR documents. Files are stored privately and downloaded through access-checked links."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Documents' }]}
        actions={
          <Can permission={P.manageDocuments}>
            <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setEditing('new')}>
              Upload document
            </Button>
          </Can>
        }
      />
      <Card>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }}>
          <TextField
            label="Search documents"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          <TextField
            select
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as DocumentCategory | '');
              setPage(0);
            }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">All categories</MenuItem>
            {CATEGORIES.map((c) => (
              <MenuItem key={c} value={c}>
                {humanize(c)}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        {error && <ErrorState error={error} onRetry={() => refetch()} />}
        <DataTable
          caption="Documents"
          columns={columns}
          data={data?.documents.items ?? []}
          loading={loading}
          total={data?.documents.total ?? 0}
          page={page}
          pageSize={25}
          onPageChange={setPage}
        />
      </Card>
      {editing && <UploadDialog document={editing} onClose={() => setEditing(null)} />}
      {versionsOf && <VersionsDialog id={versionsOf} onClose={() => setVersionsOf(null)} />}
    </>
  );
}
