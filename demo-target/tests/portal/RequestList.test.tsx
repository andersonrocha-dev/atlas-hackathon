// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequestList } from '../../apps/pharmacy-portal-demo/components/RequestList';

afterEach(cleanup);

describe('RequestList', () => {
  it('exposes a "View details" action for each request', () => {
    const onViewDetails = vi.fn();
    render(
      <RequestList
        requests={[
          { id: 'REQ-1001', title: 'Restock label printer supplies', category: 'SUPPLY_ORDER', targetPharmacyId: 'PH-101', status: 'DRAFT' },
          { id: 'REQ-1003', title: 'Repair stockroom door closer', category: 'FACILITY_MAINTENANCE', targetPharmacyId: 'PH-101', status: 'SUBMITTED' },
        ]}
        onViewDetails={onViewDetails}
      />,
    );

    const actions = screen.getAllByRole('button', { name: 'View details' });
    expect(actions).toHaveLength(2);

    fireEvent.click(actions[1]!);
    expect(onViewDetails).toHaveBeenCalledWith('REQ-1003');
  });

  it('shows an empty state without actions', () => {
    render(<RequestList requests={[]} onViewDetails={() => {}} />);
    expect(screen.getByText('No requests yet.')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'View details' })).toBeNull();
  });
});
