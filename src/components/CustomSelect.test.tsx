import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import CustomSelect from './CustomSelect';

describe('CustomSelect', () => {
  afterEach(() => {
    cleanup();
  });

  const options = [
    { value: 'gemini-text', label: 'Gemini' },
    { value: 'kimi-2.7-code', label: 'Kimi 2.7 Code', disabled: true },
    { value: 'minimax', label: 'MiniMax', disabled: true }
  ];

  it('renders the selected value in the trigger', () => {
    render(
      <CustomSelect
        value="gemini-text"
        onChange={() => {}}
        options={options}
      />
    );

    expect(screen.getByText('Gemini')).toBeTruthy();
  });

  it('opens the dropdown and shows disabled options', () => {
    render(
      <CustomSelect
        value="gemini-text"
        onChange={() => {}}
        options={options}
        placeholder="Seleccionar proveedor..."
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar proveedor...' }));

    expect(screen.getByText('Kimi 2.7 Code')).toBeTruthy();
    expect(screen.getByText('MiniMax')).toBeTruthy();
  });

  it('does not call onChange when a disabled option is clicked', () => {
    const handleChange = vi.fn();
    render(
      <CustomSelect
        value="gemini-text"
        onChange={handleChange}
        options={options}
        placeholder="Seleccionar proveedor..."
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar proveedor...' }));
    fireEvent.click(screen.getByText('Kimi 2.7 Code'));

    expect(handleChange).not.toHaveBeenCalled();
  });

  it('calls onChange when an enabled option is clicked', () => {
    const handleChange = vi.fn();
    render(
      <CustomSelect
        value="gemini-text"
        onChange={handleChange}
        options={options}
        placeholder="Seleccionar proveedor..."
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar proveedor...' }));
    fireEvent.click(screen.getAllByText('Gemini')[1]);

    expect(handleChange).toHaveBeenCalledWith('gemini-text');
  });

  it('marks disabled options with a disabled attribute or style', () => {
    render(
      <CustomSelect
        value="gemini-text"
        onChange={() => {}}
        options={options}
        placeholder="Seleccionar proveedor..."
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar proveedor...' }));
    const disabledOption = screen.getByText('Kimi 2.7 Code').closest('button');

    expect(disabledOption?.hasAttribute('disabled')).toBe(true);
  });
});
