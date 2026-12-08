import { useState } from 'react';
import { CheckCircle, FileArrowUp, Sparkle, Warning, X } from '@phosphor-icons/react';
import {
  AI_FACT_CATEGORIES,
  type AiFactCategory,
  type ExtractFactsOptions,
  type ExtractedFactsPreview,
  type SaveAiOfficialFact,
} from '../../../ai/types/ai-knowledge';

interface AiFactImportModalProps {
  open: boolean;
  extracting: boolean;
  saving: boolean;
  onClose: () => void;
  onExtract: (file: File, opts: ExtractFactsOptions) => Promise<ExtractedFactsPreview>;
  onApprove: (facts: SaveAiOfficialFact[]) => Promise<unknown>;
}

interface EditableFact extends SaveAiOfficialFact {
  selected: boolean;
}

export function AiFactImportModal({
  open,
  extracting,
  saving,
  onClose,
  onExtract,
  onApprove,
}: AiFactImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [defaultCategory, setDefaultCategory] = useState<AiFactCategory>('REGULATION');

  const [previewFileName, setPreviewFileName] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [items, setItems] = useState<EditableFact[]>([]);
  const [step, setStep] = useState<'UPLOAD' | 'REVIEW'>('UPLOAD');

  if (!open) return null;

  const resetAndClose = () => {
    setFile(null);
    setSourceUrl('');
    setEffectiveFrom('');
    setValidUntil('');
    setDefaultCategory('REGULATION');
    setPreviewFileName('');
    setWarnings([]);
    setItems([]);
    setStep('UPLOAD');
    onClose();
  };

  const handleExtract = async () => {
    if (!file) return;
    try {
      const preview = await onExtract(file, {
        sourceUrl: sourceUrl || undefined,
        effectiveFrom: effectiveFrom || undefined,
        validUntil: validUntil || undefined,
        defaultCategory,
      });
      setPreviewFileName(preview.fileName);
      setWarnings(preview.warnings ?? []);
      setItems(preview.facts.map((f) => ({ ...f, selected: true })));
      setStep('REVIEW');
    } catch {
      // Error toast is already surfaced by the mutation hook.
    }
  };

  const updateItem = (index: number, patch: Partial<EditableFact>) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const selectedItems = items.filter((i) => i.selected && i.title.trim() && i.content.trim());

  const handleApprove = async () => {
    if (selectedItems.length === 0) return;
    const payload: SaveAiOfficialFact[] = selectedItems.map(({ selected: _s, ...rest }) => ({
      ...rest,
      title: rest.title.trim(),
      content: rest.content.trim(),
      courseCode: rest.courseCode?.trim() ? rest.courseCode.trim().toUpperCase() : null,
      sourceUrl: rest.sourceUrl?.trim() || null,
      effectiveFrom: rest.effectiveFrom || null,
      validUntil: rest.validUntil || null,
      isActive: true,
    }));
    await onApprove(payload);
    resetAndClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-line bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkle className="size-5 text-brand" weight="duotone" />
            <div>
              <h2 className="text-sm font-semibold text-ink-primary">
                {step === 'UPLOAD' ? 'Import Official Facts from PDF / Image' : `Review extracted facts — ${previewFileName}`}
              </h2>
              <p className="text-xs text-ink-muted">
                {step === 'UPLOAD'
                  ? 'Upload an official FAP announcement (exam platforms, PE/FE rules, deadlines). Gemini extracts rows for your review before saving.'
                  : 'Edit or uncheck any row before approving. Approved items become active Official Facts immediately.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-md p-1 text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 'UPLOAD' ? (
            <div className="flex flex-col gap-4">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line bg-surface-subtle/40 px-4 py-8 text-center transition-colors hover:border-brand/60">
                <FileArrowUp className="size-8 text-brand" weight="duotone" />
                <span className="text-sm font-medium text-ink-primary">
                  {file ? file.name : 'Choose a PDF or image file (max 10 MB)'}
                </span>
                <span className="text-xs text-ink-muted">Supported: .pdf, .png, .jpg, .jpeg, .webp</span>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Default category</label>
                  <select
                    value={defaultCategory}
                    onChange={(e) => setDefaultCategory(e.target.value as AiFactCategory)}
                    className="h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm text-ink-primary"
                  >
                    {AI_FACT_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Source URL (optional)</label>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://fap.fpt.edu.vn/..."
                    className="h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm text-ink-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Default effective from</label>
                  <input
                    type="date"
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                    className="h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm text-ink-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Default valid until (end of term)</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm text-ink-primary"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {warnings.length > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {warnings.map((w, idx) => (
                    <p key={idx} className="flex items-center gap-1.5">
                      <Warning className="size-3.5 shrink-0" /> {w}
                    </p>
                  ))}
                </div>
              )}

              {items.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-muted">
                  No facts extracted. Try another file or add facts manually.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3 transition-colors ${
                        item.selected ? 'border-line bg-white' : 'border-line/60 bg-surface-subtle/50 opacity-60'
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) => updateItem(idx, { selected: e.target.checked })}
                          className="size-4 accent-brand"
                        />
                        <select
                          value={item.category}
                          onChange={(e) => updateItem(idx, { category: e.target.value as AiFactCategory })}
                          className="h-8 rounded-md border border-line bg-white px-2 text-xs text-ink-primary"
                        >
                          {AI_FACT_CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={item.courseCode ?? ''}
                          onChange={(e) => updateItem(idx, { courseCode: e.target.value })}
                          placeholder="Course (optional)"
                          className="h-8 w-32 rounded-md border border-line bg-white px-2 text-xs uppercase text-ink-primary"
                        />
                        <input
                          type="date"
                          value={item.validUntil ?? ''}
                          onChange={(e) => updateItem(idx, { validUntil: e.target.value })}
                          title="Valid until"
                          className="ml-auto h-8 rounded-md border border-line bg-white px-2 text-xs text-ink-primary"
                        />
                      </div>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateItem(idx, { title: e.target.value })}
                        placeholder="Title"
                        className="mb-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink-primary"
                      />
                      <textarea
                        rows={2}
                        value={item.content}
                        onChange={(e) => updateItem(idx, { content: e.target.value })}
                        placeholder="Fact content"
                        className="w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-xs text-ink-secondary"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line px-5 py-3">
          {step === 'REVIEW' ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => setStep('UPLOAD')}
              className="h-9 rounded-md border border-line px-3 text-xs font-medium text-ink-secondary hover:bg-surface-hover"
            >
              Back to upload
            </button>
          ) : (
            <span className="text-xs text-ink-muted">Nothing is saved until you approve.</span>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="h-9 rounded-md border border-line px-3.5 text-xs font-medium text-ink-secondary hover:bg-surface-hover"
            >
              Cancel
            </button>
            {step === 'UPLOAD' ? (
              <button
                type="button"
                disabled={!file || extracting}
                onClick={handleExtract}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                <Sparkle className="size-4" /> {extracting ? 'Extracting…' : 'Extract facts'}
              </button>
            ) : (
              <button
                type="button"
                disabled={selectedItems.length === 0 || saving}
                onClick={handleApprove}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                <CheckCircle className="size-4" />
                {saving ? 'Saving…' : `Approve & save (${selectedItems.length})`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
