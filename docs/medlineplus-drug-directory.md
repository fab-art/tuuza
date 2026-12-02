# MedlinePlus drug directory integration

## What the source provides

Tuuza uses the MedlinePlus AHFS Patient Medication Information Drugs A–Z directory as a discovery and name-matching source. The directory contains generic drug names and branded aliases that point to drug-information monographs. It is not a Rwanda product register, a Rwanda availability source, or a complete formal pharmacological/ATC taxonomy.

Official directory: https://medlineplus.gov/druginfo/meds/index.html
A–Z listing pages: https://medlineplus.gov/druginfo/drug_Aa.html (replace the letter for each directory page).

## Matching policy

- Preserve the Rwanda catalogue as the source for local brand names, strength, dosage form, pack, manufacturer and registration status.
- Match only exact normalized generic names automatically.
- Brand aliases, combination products, salt variants, route-specific entries and ambiguous matches require manual review.
- Never overwrite local brand names with US brand names from MedlinePlus.
- Unmatched products remain in a visible "Category mapping pending" group.
- A category derived from a MedlinePlus monograph is an AI-proposed browse category, not an official MedlinePlus taxonomy and not a WHO ATC code.
- WHO ATC remains sourced from the WHO Collaborating Centre. Rwanda registration remains separately verified against Rwanda FDA.
- Preserve the MedlinePlus drug-page URL, directory page URL, sync time and match status.
- Display attribution: "Source: MedlinePlus, National Library of Medicine." Do not use the MedlinePlus logo or imply endorsement.

## Procurement selection

A pharmacy creates one basket across medicine categories. Each basket line is matched to the lowest-priced eligible single wholesaler able to fulfil the entire requested quantity in the same currency. Eligibility checks availability status, current stock, minimum order quantity and offer expiry. Lines may be assigned to different wholesalers; checkout creates one procurement order per wholesaler/currency group using the existing atomic order RPC. No supplier offer means the item is visible but cannot be added to a confirmed order.

This first selection strategy does not split a single medicine quantity across multiple wholesalers. If no single supplier can fulfil a line, the UI reports the best single-store stock rather than silently creating a partial order.

## Source limits

MedlinePlus's public web service is search-based and returns health-topic records, not the complete Drugs A–Z directory. The directory sync therefore reads the official A–Z pages, one letter per request, and caches names/links locally. MedlinePlus asks applications to identify the source and not imply endorsement. See:
- https://medlineplus.gov/about/developers/webservices/
- https://medlineplus.gov/xml.html
- https://medlineplus.gov/about/using/usingcontent/


## AI browse categorisation

After exact directory matching, the separate `medlineplus-classifier` Edge Function reads the linked MedlinePlus drug monograph and proposes one browse category from the related-topic labels listed on MedlinePlus (for example antibiotics, diabetes medicines, blood pressure medicines, HIV medicines and pain relievers). The category is a Tuuza-generated navigation aid, not an official MedlinePlus or pharmacological taxonomy. It is stored with the exact supporting quote, rationale, model name and timestamp. A category is saved only when the quoted text is found in the fetched monograph and the model confidence threshold is met; otherwise the record is marked `needs_review`. This workflow does not write clinical monograph fields, WHO ATC codes, Rwanda registration status or pharmacist review metadata.

The classifier processes at most five records per invocation and requires `OPENAI_API_KEY` in Supabase Edge Function secrets. It must be benchmarked on pharmacist-labelled samples before unattended production use.
