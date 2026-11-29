import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Segmented } from './Segmented';

function Theme() {
  const [value, setValue] = useState<'dark' | 'light'>('dark');
  return (
    <Segmented
      label="Appearance"
      value={value}
      onChange={setValue}
      options={[
        { value: 'dark', label: 'Avond' },
        { value: 'light', label: 'Dag' },
      ]}
    />
  );
}

describe('Segmented', () => {
  it('is a radio group: click or arrow keys choose an option', async () => {
    const user = userEvent.setup();
    render(<Theme />);

    expect(screen.getByRole('radiogroup', { name: 'Appearance' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Avond' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'Dag' }));
    expect(screen.getByRole('radio', { name: 'Dag' })).toBeChecked();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Avond' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Avond' })).toHaveFocus();
  });
});
