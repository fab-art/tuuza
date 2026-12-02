import { describe, expect, it } from 'vitest'
import { evaluateMedicineField, isTrustedMedicineSourceUrl, validateMedicineIdentity } from '../medicine-intelligence-policy'

const source = {
  id: 'source-1',
  source_type: 'rwanda_fda_product_information',
  source_url: 'https://rwandafda.gov.rw/products/leaflet.pdf',
  jurisdiction: 'RW',
  exact_product_match: true,
  field_scope: ['approved_uses', 'warnings'],
  evidence_text: 'The approved indication is treatment of bronchospasm in reversible obstructive airway disease.',
}

describe('Tuuza autonomous medicine publication policy', () => {
  it('accepts official HTTPS source domains only', () => {
    expect(isTrustedMedicineSourceUrl(source.source_url)).toBe(true)
    expect(isTrustedMedicineSourceUrl('http://rwandafda.gov.rw/leaflet')).toBe(false)
    expect(isTrustedMedicineSourceUrl('https://rwandafda.gov.rw.attacker.example/leaflet')).toBe(false)
    expect(isTrustedMedicineSourceUrl('https://example.com/leaflet')).toBe(false)
  })

  it('holds clinical information unless supported by exact Rwanda product information', () => {
    const candidate = { value: 'Approved indication wording.', confidence: 0.999, evidence_source_ids: ['source-1'], evidence_quotes: ['The approved indication is treatment of bronchospasm in reversible obstructive airway disease.'], rationale: 'Exact leaflet text.' }
    expect(evaluateMedicineField('approved_uses', candidate, [source]).allowed).toBe(true)
    expect(evaluateMedicineField('contraindications', candidate, [{ ...source, jurisdiction: 'US', field_scope: ['contraindications'] }]).allowed).toBe(false)
    expect(evaluateMedicineField('approved_uses', candidate, [{ ...source, exact_product_match: false }]).allowed).toBe(false)
  })

  it('requires WHO ATC evidence and valid ATC format', () => {
    const candidate = { value: 'R03AC02', confidence: 0.999, evidence_source_ids: ['source-1'], evidence_quotes: ['WHO ATC Index classifies the ingredient under R03AC02.'], rationale: 'Index match.' }
    expect(evaluateMedicineField('atc_code', candidate, [{ ...source, source_type: 'who_atc_index', source_url: 'https://atcddd.fhi.no/atc_ddd_index/', field_scope: ['atc_code'], jurisdiction: 'INTL', evidence_text: 'WHO ATC Index classifies the ingredient under R03AC02.' }]).allowed).toBe(true)
    expect(evaluateMedicineField('atc_code', { ...candidate, value: 'R03AC2' }, [{ ...source, source_type: 'who_atc_index', source_url: 'https://atcddd.fhi.no/atc_ddd_index/', field_scope: ['atc_code'], jurisdiction: 'INTL', evidence_text: 'WHO ATC Index classifies the ingredient under R03AC02.' }]).allowed).toBe(false)
  })

  it('rejects weak, uncited and out-of-scope candidates', () => {
    const candidate = { value: 'Possible beta agonist', confidence: 0.8, evidence_source_ids: ['source-1'], evidence_quotes: ['The approved indication is treatment of bronchospasm in reversible obstructive airway disease.'], rationale: 'Guess.' }
    expect(evaluateMedicineField('approved_uses', candidate, [source]).allowed).toBe(false)
    expect(evaluateMedicineField('approved_uses', { ...candidate, confidence: 0.999, evidence_source_ids: [] }, [source]).allowed).toBe(false)
    expect(evaluateMedicineField('approved_uses', { ...candidate, confidence: 0.999, evidence_quotes: [] }, [source]).allowed).toBe(false)
    expect(evaluateMedicineField('contraindications', { ...candidate, confidence: 0.999 }, [source]).allowed).toBe(false)
  })

  it('quarantines uncertain identity and conflicting records', () => {
    expect(validateMedicineIdentity(true, 0.999, []).allowed).toBe(true)
    expect(validateMedicineIdentity(false, 0.999, []).allowed).toBe(false)
    expect(validateMedicineIdentity(true, 0.999, ['strength conflict']).allowed).toBe(false)
    expect(validateMedicineIdentity(true, 0.90, []).allowed).toBe(false)
  })
})
