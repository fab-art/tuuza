import { describe, expect, it } from 'vitest'
import { classifyDemoMedicine, DEMO_MEDICINE_GROUPS, groupForDemoClass } from '../demo-medicine-library'

describe('local demo medicine library', () => {
  it('groups common Rwanda catalogue ingredients into browse classes', () => {
    expect(classifyDemoMedicine('Amoxicillin trihydrate')).toBe('Antibiotics')
    expect(classifyDemoMedicine('Apixaban')).toBe('Blood thinners')
    expect(classifyDemoMedicine('Metformin')).toBe('Diabetes medicines')
    expect(classifyDemoMedicine('Paracetamol')).toBe('Pain medicines')
  })

  it('keeps unmatched records visible in a review bucket', () => {
    expect(classifyDemoMedicine('Unknown ingredient xyz')).toBe('Other / Needs review')
    expect(groupForDemoClass('Other / Needs review')).toBe('Other medicine groups')
  })

  it('has unique category labels across the card groups', () => {
    const labels = DEMO_MEDICINE_GROUPS.flatMap(group => [...group.children])
    expect(new Set(labels).size).toBe(labels.length)
  })
})
