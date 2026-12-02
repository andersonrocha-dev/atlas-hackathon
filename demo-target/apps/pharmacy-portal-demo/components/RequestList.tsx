import type { RequestDTO } from '../../../shared/contracts/request';

export interface RequestListProps {
  requests: readonly RequestDTO[];
  onViewDetails: (requestId: string) => void;
}

/** Table of administrative requests. Labels here are local to this component. */
export function RequestList({ requests, onViewDetails }: RequestListProps) {
  if (requests.length === 0) return <p>No requests yet.</p>;
  return (
    <table aria-label="Requests">
      <thead>
        <tr>
          <th scope="col">Request</th>
          <th scope="col">Pharmacy</th>
          <th scope="col">Status</th>
          <th scope="col">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {requests.map((request) => (
          <tr key={request.id}>
            <td>{request.title}</td>
            <td>{request.targetPharmacyId}</td>
            <td>{request.status}</td>
            <td>
              <button type="button" onClick={() => onViewDetails(request.id)}>
                View details
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
