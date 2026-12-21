import type { ReactNode } from 'react';
import type { Control } from 'react-hook-form';
import { Box, Stack, Typography } from '@sinnapi/ui';
import { ControlledField, ControlledDateField, type SelectOption } from '@sinnapi/ui/forms';
import type { EventFormValues } from '../../schema';
import EventBudgetFields from './EventBudgetFields';

type Props = {
  control: Control<EventFormValues>;
  /** Occasions from `event_types`, supplied by the owning form. */
  eventTypeOptions: SelectOption[];
  /** Disables the occasion select until the vocabulary lands. */
  eventTypesLoading: boolean;
  /** Edit mode: an existing event may already be dated in the past. */
  allowPastDate?: boolean;
};

/**
 * The editable event fields, grouped the way a client thinks about an event:
 * what it is, when and where, what vendors should know, and what it may cost.
 * Purely presentational: the owning form supplies `control` and the occasion
 * options and handles submit.
 */
export default function EventFormFields({
  control,
  eventTypeOptions,
  eventTypesLoading,
  allowPastDate = false,
}: Props) {
  return (
    <Stack spacing={3}>
      <Section title="The basics">
        <ControlledField
          name="title"
          control={control}
          label="Event name"
          placeholder="e.g. Sarah & John's wedding"
          required
          autoFocus
        />
        {/* A select, not a text box: the occasion is what vendors and the
            public site filter by, so a typed one would file the event outside
            every facet a vendor browses. */}
        <ControlledField
          name="event_type_id"
          control={control}
          label="Type of event"
          options={eventTypeOptions}
          disabled={eventTypesLoading}
          helperText={
            eventTypesLoading
              ? 'Loading event types…'
              : 'Helps the right vendors find your event. You can leave it unset.'
          }
        />
      </Section>

      <Section title="When & where">
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          }}
        >
          {/* Only future dates when posting; an edit keeps whatever date the
              event already has. Optional either way, as the schema has it. */}
          <ControlledDateField
            name="event_date"
            control={control}
            label="Date (optional)"
            disablePast={!allowPastDate}
          />
          <ControlledField name="location" control={control} label="Venue or area" />
        </Box>
      </Section>

      <Section title="Details for vendors">
        <ControlledField
          name="description"
          control={control}
          label="Describe your event"
          placeholder="Guest numbers, style, what you need help with…"
          multiline
          minRows={4}
        />
      </Section>

      {/* A budget is what vendors weigh an event by before expressing interest,
          and the figure its payment terms are priced against. The same control
          the terms dialog uses, so the rules cannot drift apart. */}
      <Section title="Budget" hint="Optional">
        <EventBudgetFields
          control={control}
          helperText="Roughly what you expect to spend. Vendors use it to judge whether they can help."
        />
      </Section>
    </Stack>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mb: 1.5 }}>
        <Typography variant="subtitle2" fontWeight={700}>
          {title}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </Stack>
      <Stack spacing={2}>{children}</Stack>
    </Box>
  );
}
