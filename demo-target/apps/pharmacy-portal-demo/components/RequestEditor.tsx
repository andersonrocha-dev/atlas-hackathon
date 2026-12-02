import { useState } from 'react';
import type { Pharmacy } from '../../../shared/contracts/pharmacy';
import type { RequestDTO } from '../../../shared/contracts/request';
import type { Actor } from '../../../shared/contracts/roles';
import { isEditableDraft } from '../../../services/request-service/requestPolicy';
import { submitRequestApi, type SubmitResponse } from '../api/requestsClient';
import { PharmacySelector } from './PharmacySelector';

/** Maps gateway status codes to user-facing messages. */
export function submitErrorMessage(status: number): string {
  switch (status) {
    case 403:
      return 'You can only submit requests for your own pharmacy.';
    case 404:
      return 'This request no longer exists.';
    case 409:
      return 'This request has already been submitted.';
    default:
      return 'Something went wrong. Try again.';
  }
}

export interface RequestEditorProps {
  actor: Actor;
  request: RequestDTO;
  pharmacies: readonly Pharmacy[];
  submit?: (requestId: string) => Promise<SubmitResponse>;
}

/**
 * Draft editor. Only drafts are editable (BR-04); the server enforces the same
 * rule and is the authority (BR-08).
 *
 * @rule BR-04
 * @rule BR-08
 */
export function RequestEditor({ actor, request, pharmacies, submit = submitRequestApi }: RequestEditorProps) {
  const [title, setTitle] = useState(request.title);
  const [targetPharmacyId, setTargetPharmacyId] = useState(request.targetPharmacyId);
  const [status, setStatus] = useState(request.status);
  const [error, setError] = useState<string | null>(null);
  const editable = isEditableDraft(status);

  async function handleSubmit() {
    setError(null);
    const result = await submit(request.id);
    if (result.ok) setStatus(result.request.status);
    else setError(submitErrorMessage(result.status));
  }

  return (
    <form
      aria-label="Edit request"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <label>
        Title
        <input value={title} disabled={!editable} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <PharmacySelector
        actor={actor}
        pharmacies={pharmacies}
        value={targetPharmacyId}
        onChange={setTargetPharmacyId}
      />
      <button type="submit" disabled={!editable}>
        Submit request
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
