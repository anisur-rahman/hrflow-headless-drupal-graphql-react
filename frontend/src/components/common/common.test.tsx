import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusChip } from './StatusChip';

describe('StatusChip', () => {
  it('always renders a text label (color is not the only cue)', () => {
    render(<StatusChip status="ON_LEAVE" />);
    expect(screen.getByText('On leave')).toBeInTheDocument();
  });
});

describe('ConfirmDialog', () => {
  it('requires a comment when configured', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Reject request"
        comment="required"
        confirmLabel="Reject"
        onConfirm={onConfirm}
        onClose={() => undefined}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('Please explain your decision.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Comment (required)'), 'Coverage gap');
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(onConfirm).toHaveBeenCalledWith('Coverage gap');
  });
});
