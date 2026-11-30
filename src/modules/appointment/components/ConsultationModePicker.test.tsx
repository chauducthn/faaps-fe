import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConsultationModePicker } from './ConsultationModePicker';

describe('ConsultationModePicker', () => {
  it('switches consultation mode and only shows location input for OFFLINE', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onLocationChange = vi.fn();
    const { rerender } = render(
      <ConsultationModePicker value="MEET" onChange={onChange} location="" onLocationChange={onLocationChange} />,
    );

    expect(screen.queryByLabelText(/preferred location/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /in person/i }));
    expect(onChange).toHaveBeenCalledWith('OFFLINE');

    rerender(
      <ConsultationModePicker value="OFFLINE" onChange={onChange} location="" onLocationChange={onLocationChange} />,
    );
    const input = screen.getByLabelText(/preferred location/i);
    await user.type(input, 'Alpha 201');
    expect(onLocationChange).toHaveBeenCalled();
  });
});
