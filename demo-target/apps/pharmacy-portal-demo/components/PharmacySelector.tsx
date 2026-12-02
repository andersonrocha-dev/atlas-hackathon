import type { Pharmacy } from '../../../shared/contracts/pharmacy';
import type { Actor } from '../../../shared/contracts/roles';

/**
 * Pharmacies the actor may pick as a submission target. Mirrors the current
 * submission policy: the home pharmacy only, for every role.
 *
 * This is a convenience filter, not a security boundary; the server re-checks
 * authorization on submit.
 *
 * @rule BR-01
 * @rule BR-02
 * @rule BR-08
 */
export function selectableSubmissionTargets(actor: Actor, pharmacies: readonly Pharmacy[]): Pharmacy[] {
  return pharmacies.filter((pharmacy) => pharmacy.id === actor.homePharmacyId);
}

export interface PharmacySelectorProps {
  actor: Actor;
  pharmacies: readonly Pharmacy[];
  value: string;
  onChange: (pharmacyId: string) => void;
}

export function PharmacySelector({ actor, pharmacies, value, onChange }: PharmacySelectorProps) {
  const options = selectableSubmissionTargets(actor, pharmacies);
  return (
    <label>
      Submit for pharmacy
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((pharmacy) => (
          <option key={pharmacy.id} value={pharmacy.id}>
            {pharmacy.name} ({pharmacy.id})
          </option>
        ))}
      </select>
    </label>
  );
}
