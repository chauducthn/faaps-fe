import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AiConfigForm from './AiConfigForm';

const noop = () => {};

function renderForm(mode: 'create' | 'edit' | 'view' = 'create') {
  return render(
    <AiConfigForm
      open
      mode={mode}
      initial={null}
      onClose={noop}
      onSubmit={noop}
    />,
  );
}

describe('AiConfigForm wizard', () => {
  it('shows only the configuration group on the first step', () => {
    renderForm();
    expect(screen.getByLabelText('Configuration name')).toBeInTheDocument();
    expect(screen.getByLabelText('Provider API key')).toBeInTheDocument();
    expect(screen.getByLabelText('Active configuration')).toBeInTheDocument();
    expect(screen.queryByLabelText('Max tokens')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('System prompt')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Fallback message')).not.toBeInTheDocument();
  });

  it('shows the four steps in the stepper nav', () => {
    renderForm();
    const nav = screen.getByRole('navigation', { name: 'Configuration steps' });
    expect(nav).toHaveTextContent('Configuration');
    expect(nav).toHaveTextContent('Limits');
    expect(nav).toHaveTextContent('System prompt');
    expect(nav).toHaveTextContent('Fallback');
  });

  it('switches groups through the stepper nav', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Configuration name'), 'Advisor Chat');
    await user.click(screen.getByRole('button', { name: /Limits/ }));
    expect(screen.getByLabelText('Max tokens')).toBeInTheDocument();
    expect(screen.queryByLabelText('Configuration name')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /System prompt/ }));
    expect(screen.getByLabelText('System prompt')).toBeInTheDocument();
    expect(screen.queryByLabelText('Fallback message')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Fallback/ }));
    expect(screen.getByLabelText('Fallback message')).toBeInTheDocument();
  });

  it('keeps Next disabled until the configuration group is valid', async () => {
    const user = userEvent.setup();
    renderForm();

    const next = screen.getByRole('button', { name: /Next/ });
    expect(next).toBeDisabled();

    await user.type(screen.getByLabelText('Configuration name'), 'Advisor Chat');
    await waitFor(() => expect(screen.getByRole('button', { name: /Next/ })).toBeEnabled());
  });

  it('accepts a single-character name', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Configuration name'), 'A');
    await waitFor(() => expect(screen.getByRole('button', { name: /Next/ })).toBeEnabled());
    expect(screen.queryByText(/at least 2 characters/i)).not.toBeInTheDocument();
  });

  it('moves to the next group when the current one is valid', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Configuration name'), 'Advisor Chat');
    await user.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() => expect(screen.getByLabelText('Max tokens')).toBeInTheDocument());
  });

  it('shows the submit button on the last group', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Configuration name'), 'Advisor Chat');
    await user.click(screen.getByRole('button', { name: /Fallback/ }));
    expect(screen.getByRole('button', { name: /Create configuration/ })).toBeInTheDocument();
  });

  it('returns to the previous group on Back', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Configuration name'), 'Advisor Chat');
    await user.click(screen.getByRole('button', { name: /System prompt/ }));
    await user.click(screen.getByRole('button', { name: /Back/ }));
    expect(screen.getByLabelText('Max tokens')).toBeInTheDocument();
  });

  it('does not jump forward past an invalid configuration group', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: /System prompt/ }));
    expect(screen.getByLabelText('Configuration name')).toBeInTheDocument();
  });

  it('renders the read-only view with navigation but no submit', () => {
    renderForm('view');
    expect(screen.getAllByRole('button', { name: 'Close' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Create configuration/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next/ })).toBeInTheDocument();
  });
});

describe('AiConfigForm submit', () => {
  it('sends the values of every group', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <AiConfigForm open mode="create" initial={null} onClose={noop} onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText('Configuration name'), 'Advisor Chat');
    await user.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() => expect(screen.getByLabelText('Max tokens')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() => expect(screen.getByLabelText('System prompt')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() => expect(screen.getByLabelText('Fallback message')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Create configuration/ }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const values = onSubmit.mock.calls[0][0];
    expect(values.name).toBe('Advisor Chat');
    expect(values.provider).toBe('GEMINI');
    expect(values.maxTokens).toBe(4096);
  });
});
