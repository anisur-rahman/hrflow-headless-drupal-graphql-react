import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@apollo/client';
import { Autocomplete, Box, InputAdornment, TextField, Typography } from '@mui/material';
import { Briefcase, FileText, Search, User } from 'lucide-react';
import { GlobalSearchQuery } from '@/graphql/queries/viewer';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const ICONS = { employee: User, job: Briefcase, document: FileText } as const;

export function GlobalSearch() {
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const term = useDebouncedValue(input.trim(), 250);
  const { data, loading } = useQuery(GlobalSearchQuery, {
    variables: { term },
    skip: term.length < 2,
    fetchPolicy: 'cache-first',
  });
  const options = term.length >= 2 ? (data?.search ?? []) : [];

  return (
    <Autocomplete
      sx={{ width: { xs: '100%', sm: 360 } }}
      options={options}
      loading={loading}
      filterOptions={(x) => x}
      getOptionLabel={(o) => o.title}
      inputValue={input}
      onInputChange={(_, value) => setInput(value)}
      onChange={(_, option) => {
        if (option) {
          navigate(option.url);
          setInput('');
        }
      }}
      noOptionsText={term.length < 2 ? 'Type at least two characters' : 'No results'}
      isOptionEqualToValue={(a, b) => a.type === b.type && a.id === b.id}
      renderOption={(props, option) => {
        const Icon = ICONS[option.type as keyof typeof ICONS] ?? Search;
        const { key, ...rest } = props as typeof props & { key: string };
        return (
          <Box component="li" key={key} {...rest} sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <Icon size={16} aria-hidden />
            <Box>
              <Typography variant="body2">{option.title}</Typography>
              <Typography variant="caption" color="text.secondary">
                {option.type} · {option.subtitle}
              </Typography>
            </Box>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="Search employees, jobs, documents"
          slotProps={{
            htmlInput: { ...params.inputProps, 'aria-label': 'Global search' },
            input: {
              ...params.InputProps,
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} aria-hidden />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  );
}
