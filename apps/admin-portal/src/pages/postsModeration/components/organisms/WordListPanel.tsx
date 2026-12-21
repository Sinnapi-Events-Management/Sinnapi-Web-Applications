import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material';
import { rpcErrorMessage } from '@sinnapi/ui';
import { useAddTerm, useRemoveTerm, useTerms } from '../../hooks/postsModerationApi';
import { MODERATION_ERRORS, TERM_KIND_LABEL, type ModerationTerm } from '../../schema';

const KINDS = Object.keys(TERM_KIND_LABEL) as ModerationTerm['kind'][];

/**
 * The words and phrases the content check holds posts for. A match never
 * rejects a post: it waits here for a person to look at it.
 */
export default function WordListPanel({ onDone }: { onDone: (message: string) => void }) {
  const q = useTerms();
  const add = useAddTerm();
  const remove = useRemoveTerm();
  const [term, setTerm] = useState('');
  const [kind, setKind] = useState<ModerationTerm['kind']>('scam_phrase');

  const submit = () =>
    add.mutate(
      { term: term.trim(), kind },
      {
        onSuccess: () => {
          setTerm('');
          onDone(`“${term.trim()}” added.`);
        },
      },
    );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 900 }}>
      <Typography color="text.secondary">
        Posts and comments that contain one of these are held for review instead of going out
        straight away. Phone numbers, emails and links are caught without being listed here.
      </Typography>
      <Paper
        variant="outlined"
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        sx={{ borderRadius: 3.5, p: 2, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}
      >
        <TextField
          label="Word or phrase"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          inputProps={{ maxLength: 80 }}
          sx={{ flex: 2, minWidth: 220 }}
        />
        <TextField
          select
          label="Kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as ModerationTerm['kind'])}
          sx={{ flex: 1, minWidth: 180 }}
        >
          {KINDS.map((k) => (
            <MenuItem key={k} value={k}>
              {TERM_KIND_LABEL[k]}
            </MenuItem>
          ))}
        </TextField>
        <Button
          type="submit"
          variant="contained"
          color="secondary"
          disableElevation
          disabled={term.trim().length < 2 || add.isPending}
          sx={{ minHeight: 56, px: 3, fontWeight: 700 }}
        >
          Add
        </Button>
      </Paper>
      {(add.error || remove.error) && (
        <Alert severity="error">
          {rpcErrorMessage(add.error ?? remove.error, MODERATION_ERRORS)}
        </Alert>
      )}
      {q.isLoading ? (
        <Skeleton variant="rounded" height={120} />
      ) : q.error ? (
        <Alert severity="error">{rpcErrorMessage(q.error, MODERATION_ERRORS)}</Alert>
      ) : (
        KINDS.map((k) => {
          const terms = (q.data ?? []).filter((t) => t.kind === k);
          return (
            <Box component="section" key={k} aria-labelledby={`terms-${k}`}>
              <Typography id={`terms-${k}`} component="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {TERM_KIND_LABEL[k]} ({terms.length})
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {terms.length === 0 ? (
                  <Typography color="text.secondary">None yet.</Typography>
                ) : (
                  terms.map((t) => (
                    <Chip
                      key={t.id}
                      label={t.term}
                      onDelete={() =>
                        remove.mutate(t.id, { onSuccess: () => onDone(`“${t.term}” removed.`) })
                      }
                      sx={{ fontSize: '1rem' }}
                    />
                  ))
                )}
              </Box>
            </Box>
          );
        })
      )}
    </Box>
  );
}
