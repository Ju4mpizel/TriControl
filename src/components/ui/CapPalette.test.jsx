import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CapPalette from './CapPalette.jsx';

describe('CapPalette', () => {
  it('muestra los 11 gorros y marca el actual', () => {
    render(<CapPalette value="Amarillo" onChange={() => {}} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(11);
    expect(screen.getByRole('radio', { name: 'Amarillo' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Amarillo', { selector: 'strong' })).toBeInTheDocument();
  });

  it('avisa el color elegido', () => {
    const onChange = vi.fn();
    render(<CapPalette value="Amarillo" onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Verde' }));
    expect(onChange).toHaveBeenCalledWith('Verde');
  });

  it('nombra un color libre como personalizado', () => {
    render(<CapPalette value="#123456" onChange={() => {}} />);
    expect(screen.getByText('personalizado')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });

  it('sin gorro: dice "Sin gorro" y no marca ninguno', () => {
    render(<CapPalette value={null} onChange={() => {}} />);
    expect(screen.getByText('Sin gorro')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    expect(screen.getByLabelText('Otro color')).toHaveTextContent('+');
  });
});
