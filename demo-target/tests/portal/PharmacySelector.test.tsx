// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PharmacySelector, selectableSubmissionTargets } from '../../apps/pharmacy-portal-demo/components/PharmacySelector';
import { PHARMACIES } from '../../services/pharmacy-directory/directoryData';
import { user } from '../support/harness';

afterEach(cleanup);

describe('PharmacySelector — standard employee', () => {
  it('offers only the home pharmacy as a submission target', () => {
    expect(selectableSubmissionTargets(user('U-EMP-102'), PHARMACIES).map((pharmacy) => pharmacy.id)).toEqual(['PH-102']);
  });

  it('renders a single option for the home pharmacy', () => {
    render(<PharmacySelector actor={user('U-EMP-201')} pharmacies={PHARMACIES} value="PH-201" onChange={() => {}} />);
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.getAttribute('value'))).toEqual(['PH-201']);
  });
});
