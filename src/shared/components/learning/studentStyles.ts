/*
 * Shared visual language for the student portal.
 *
 * The student portal uses the same tokens as the admin portal (see
 * `src/styles/tokens.css`), so every value below is a token, never a hex
 * literal. Keeping the classes in one place keeps the student pages
 * consistent and makes a token change a one-line edit.
 */

/** Card shell: 1px border over a shadow, 10px radius. */
export const studentCardClass = 'rounded-lg border border-line bg-white shadow-2xs';

/** Card shell that fills the available height of its column. */
export const studentCardFillClass = `${studentCardClass} flex min-h-0 flex-col overflow-hidden`;

/** Eyebrow / section label. */
export const studentEyebrowClass = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle';

/** Section heading inside a card. */
export const studentSectionTitleClass = 'text-sm font-semibold tracking-tight text-ink-primary';

/** Muted helper text under a heading or a field. */
export const studentHintClass = 'text-xs text-ink-muted';

/** Form label. */
export const studentLabelClass = 'mb-1.5 block text-[13px] font-medium text-ink-secondary';

/** Input, select and textarea share the same border, focus ring and invalid state. */
export const studentFieldBase =
  'w-full rounded-md border bg-white px-3 text-sm text-ink-primary placeholder:text-ink-subtle transition-colors ' +
  'focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-page disabled:opacity-60';

export const studentInputClass = (invalid?: boolean) =>
  `${studentFieldBase} h-9 ${invalid ? 'border-red-300 bg-red-50/40 focus:border-red-400 focus:ring-red-200' : 'border-line hover:border-ink-subtle/50 focus:border-brand focus:ring-brand/15'}`;

export const studentTextareaClass = (invalid?: boolean) =>
  `${studentFieldBase} resize-none py-2 ${invalid ? 'border-red-300 bg-red-50/40 focus:border-red-400 focus:ring-red-200' : 'border-line hover:border-ink-subtle/50 focus:border-brand focus:ring-brand/15'}`;

export const studentSelectClass = (invalid?: boolean) =>
  `${studentFieldBase} h-9 ${invalid ? 'border-red-300 bg-red-50/40 focus:border-red-400 focus:ring-red-200' : 'border-line hover:border-ink-subtle/50 focus:border-brand focus:ring-brand/15'}`;

/** Primary action: the single orange button of a block. */
export const studentPrimaryButtonClass =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white ' +
  'transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
  'disabled:cursor-not-allowed disabled:opacity-55';

/** Secondary action: neutral outline button. */
export const studentSecondaryButtonClass =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-3.5 text-[13px] font-medium ' +
  'text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-55';

/** Destructive action. */
export const studentDangerButtonClass =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-red-600 px-3.5 text-[13px] font-semibold text-white ' +
  'transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 ' +
  'disabled:cursor-not-allowed disabled:opacity-55';

/** Small inline tag (course code, cohort, counter). 6px radius per the shape rules. */
export const studentTagClass = 'inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-medium';

/** Brand-toned tag: codes, majors, active filters. */
export const studentTagBrandClass = `${studentTagClass} bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20`;

/** Neutral tag: semester, credits, secondary metadata. */
export const studentTagNeutralClass = `${studentTagClass} bg-surface-page text-ink-muted ring-1 ring-inset ring-line`;

/** Filter chip, inactive state. */
export const studentChipClass =
  'inline-flex h-7 items-center gap-1 rounded-sm px-2 text-[11px] font-medium transition-colors ' +
  'bg-surface-page text-ink-muted ring-1 ring-inset ring-line hover:bg-surface-hover hover:text-ink-primary';

/** Filter chip, active state. */
export const studentChipActiveClass =
  'inline-flex h-7 items-center gap-1 rounded-sm px-2 text-[11px] font-semibold transition-colors ' +
  'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/25';

/** Semantic icon tile: 36px, brand accent. */
export const studentIconTileClass =
  'flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset ring-brand/20';

/** Neutral semantic icon tile: 36px, no accent. */
export const studentIconTileNeutralClass =
  'flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-page text-ink-muted ring-1 ring-inset ring-line';

/** Progress track and fill: fully rounded, per the shape rules. */
export const studentProgressTrackClass = 'h-1.5 w-full overflow-hidden rounded-full bg-line-soft';

export const studentProgressFillClass = 'h-full rounded-full bg-brand transition-[width]';

/** Tinted panel that groups dependent fields. */
export const studentPanelClass = 'rounded-md border border-line bg-surface-page p-3';

/** Muted hairline divider between rows. */
export const studentDividerClass = 'divide-y divide-line-soft';

/** Section tab strip: 8px radius, neutral surface, hairline border. */
export const studentTabListClass =
  'inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-line bg-surface-page p-0.5';

/**
 * Tab button inside `studentTabListClass`.
 * The active tab is the orange accent — orange is the only accent hue in the product.
 */
export const studentTabClass = (active: boolean) =>
  `inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors ${
    active
      ? 'bg-brand text-white shadow-2xs [&>svg]:text-white'
      : 'text-ink-muted hover:bg-surface-hover hover:text-ink-primary [&>svg]:text-ink-subtle'
  }`;

/** Segmented switch (view modes): same anatomy as tabs but with a neutral active state. */
export const studentSegmentListClass =
  'inline-flex h-9 items-center rounded-lg border border-line bg-surface-page p-0.5';

export const studentSegmentClass = (active: boolean) =>
  `inline-flex h-full items-center rounded-md px-3 text-[13px] font-medium transition-colors ${
    active ? 'bg-white text-ink-primary shadow-2xs ring-1 ring-line' : 'text-ink-muted hover:text-ink-primary'
  }`;

/*
 * Viewport-contained workspace (the student shell is one viewport tall, like the admin one).
 *
 * A page root with `studentWorkspaceClass` fills <main>; on lg screens its working grid takes the
 * remaining height (`studentWorkspaceGridClass`) and every column scrolls on its own
 * (`studentPaneClass` + `studentPaneScrollClass`), so headers and actions never move. Below lg, or when the
 * viewport is shorter than the floor, the page stacks and <main> scrolls instead.
 */
export const studentWorkspaceClass = 'flex w-full flex-col gap-4 lg:min-h-[34rem] lg:flex-1';

/** The grid that takes the height left under the page header. */
export const studentWorkspaceGridClass = 'grid gap-4 lg:min-h-0 lg:flex-1';

/** A card that is one column of the workspace: header on top, scrolling body below. */
export const studentPaneClass = 'flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs';

/** The scrolling body of a pane. */
export const studentPaneScrollClass = 'min-h-0 flex-1 overflow-y-auto overscroll-contain';

/** Pane header row: title on the left, meta or actions on the right. */
export const studentPaneHeaderClass = 'flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-4 py-3';
