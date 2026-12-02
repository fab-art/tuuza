export const DEMO_MEDICINE_GROUPS = [
  { name: 'Anti-infectives', children: ['Antibiotics', 'Antivirals', 'Antifungals', 'Antiparasitics', 'Antituberculosis medicines'] },
  { name: 'Cardiovascular & blood', children: ['Blood pressure medicines', 'Heart medicines', 'Blood thinners', 'Cholesterol medicines', 'Blood disorders'] },
  { name: 'Endocrine & metabolic', children: ['Diabetes medicines', 'Hormones', 'Thyroid medicines', 'Corticosteroids', 'Metabolic medicines'] },
  { name: 'Nervous system & mental health', children: ['Antidepressants', 'Antipsychotics', 'Antiepileptics', 'Sedatives', 'Pain medicines', 'Anaesthetics'] },
  { name: 'Respiratory & allergy', children: ['Asthma medicines', 'Allergy medicines', 'Cold and cough medicines'] },
  { name: 'Gastrointestinal', children: ['Acid-reducing medicines', 'Antiemetics', 'Laxatives', 'Antidiarrhoeals'] },
  { name: 'Cancer & immune system', children: ['Cancer medicines', 'Immunosuppressants', 'Immunomodulators'] },
  { name: 'Reproductive & genitourinary', children: ['Contraceptives', 'Fertility medicines', 'Urological medicines'] },
  { name: 'Other medicine groups', children: ['Dermatology medicines', 'Eye and ear medicines', 'Vaccines and biologics', 'Vitamins and minerals', 'Other / Needs review'] },
] as const

const rules: Array<[string, RegExp]> = [
 ['Antituberculosis medicines', /rifampicin|rifampin|isoniazid|ethambutol|pyrazinamide|pretomanid|bedaquiline|delamanid/],
 ['Antivirals', /acyclovir|valacyclovir|ganciclovir|tenofovir|lamivudine|dolutegravir|efavirenz|nevirapine|emtricitabine|abacavir|lopinavir|ritonavir|oseltamivir|sofosbuvir|ledipasvir|entecavir/],
 ['Antifungals', /fluconazole|itraconazole|ketoconazole|clotrimazole|miconazole|terbinafine|nystatin|amphotericin|voriconazole|griseofulvin/],
 ['Antiparasitics', /artemether|lumefantrine|albendazole|mebendazole|ivermectin|praziquantel|metronidazole|tinidazole|nitazoxanide|atovaquone|proguanil|quinine/],
 ['Antibiotics', /amoxicillin|clavulan|azithromycin|cef[a-z]+|cephalexin|ciprofloxacin|levofloxacin|doxycycline|tetracycline|gentamicin|ceftriaxone|meropenem|piperacillin|vancomycin|cloxacillin|flucloxacillin|erythromycin|clarithromycin|clindamycin|co-trimoxazole|trimethoprim|sulfamethoxazole|sulphamethoxazole|nitrofurantoin|fosfomycin|chloramphenicol/],
 ['Blood thinners', /apixaban|rivaroxaban|dabigatran|warfarin|heparin|enoxaparin|clopidogrel|ticagrelor|aspirin/],
 ['Cholesterol medicines', /atorvastatin|rosuvastatin|simvastatin|pravastatin|ezetimibe|fenofibrate/],
 ['Diabetes medicines', /metformin|insulin|glimepiride|gliclazide|glibenclamide|sitagliptin|vildagliptin|linagliptin|empagliflozin|dapagliflozin|canagliflozin|liraglutide|semaglutide|pioglitazone/],
 ['Blood pressure medicines', /amlodipine|telmisartan|losartan|valsartan|enalapril|lisinopril|ramipril|captopril|bisoprolol|atenolol|carvedilol|nifedipine|hydrochlorothiazide|indapamide|furosemide|spironolactone/],
 ['Heart medicines', /digoxin|amiodarone|adenosine|isosorbide|nitroglycerin|glyceryl trinitrate|ivabradine|dobutamine|dopamine/],
 ['Blood disorders', /iron|ferrous|folic acid|cyanocobalamin|epoetin|darbepoetin|filgrastim|tranexamic acid/],
 ['Antidepressants', /fluoxetine|sertraline|escitalopram|citalopram|amitriptyline|imipramine|venlafaxine|duloxetine|mirtazapine|paroxetine/],
 ['Antipsychotics', /haloperidol|risperidone|olanzapine|quetiapine|aripiprazole|chlorpromazine|clozapine/],
 ['Antiepileptics', /valproate|valproic acid|carbamazepine|sodium valproate|levetiracetam|phenytoin|phenobarbital|lamotrigine|topiramate|pregabalin|gabapentin|brivaracetam/],
 ['Sedatives', /diazepam|lorazepam|midazolam|clonazepam|alprazolam|zolpidem/],
 ['Pain medicines', /paracetamol|acetaminophen|ibuprofen|diclofenac|naproxen|celecoxib|etoricoxib|tramadol|morphine|codeine|ketorolac|meloxicam|ketoprofen|pethidine/],
 ['Anaesthetics', /propofol|lidocaine|lignocaine|bupivacaine|ketamine|isoflurane|sevoflurane|atracurium|cisatracurium|rocuronium|succinylcholine/],
 ['Asthma medicines', /salbutamol|albuterol|ipratropium|budesonide|beclometasone|fluticasone|formoterol|salmeterol|montelukast|theophylline|aminophylline/],
 ['Allergy medicines', /cetirizine|loratadine|fexofenadine|bilastine|chlorpheniramine|diphenhydramine|promethazine/],
 ['Cold and cough medicines', /dextromethorphan|guaifenesin|ambroxol|bromhexine|pseudoephedrine|phenylephrine/],
 ['Acid-reducing medicines', /omeprazole|esomeprazole|pantoprazole|lansoprazole|rabeprazole|famotidine|ranitidine|magnesium hydroxide|aluminium hydroxide/],
 ['Antiemetics', /ondansetron|metoclopramide|domperidone|prochlorperazine|granisetron/],
 ['Laxatives', /lactulose|bisacodyl|senna|macrogol|polyethylene glycol/],
 ['Antidiarrhoeals', /loperamide|racecadotril|oral rehydration/],
 ['Cancer medicines', /methotrexate|cyclophosphamide|paclitaxel|docetaxel|doxorubicin|imatinib|tamoxifen|letrozole|anastrozole|palbociclib|capecitabine|cisplatin|carboplatin|vincristine|rituximab/],
 ['Immunosuppressants', /tacrolimus|cyclosporine|ciclosporin|azathioprine|mycophenolate|sirolimus/],
 ['Immunomodulators', /immunoglobulin|interferon|adalimumab|infliximab|etanercept/],
 ['Contraceptives', /levonorgestrel|ethinylestradiol|ethinyl estradiol|desogestrel|medroxyprogesterone|norethisterone|progesterone/],
 ['Fertility medicines', /clomiphene|clomifene|letrozole|follicle stimulating|follitropin|human chorionic gonadotropin|hcg/],
 ['Urological medicines', /tamsulosin|finasteride|dutasteride|sildenafil|tadalafil|oxybutynin|solifenacin/],
 ['Dermatology medicines', /mupirocin|betamethasone|hydrocortisone|clobetasol|mometasone|fusidic acid|adapalene|benzoyl peroxide|permethrin|ivermectin cream|sertaconazole/],
 ['Eye and ear medicines', /timolol eye|latanoprost|chloramphenicol eye|ciprofloxacin eye|ofloxacin eye|carboxymethylcellulose|dexamethasone eye/],
 ['Vaccines and biologics', /vaccine|immunoglobulin|insulin human|epoetin|darbepoetin|oxytocin/],
 ['Thyroid medicines', /levothyroxine|thyroxine|carbimazole|methimazole|propylthiouracil/],
 ['Corticosteroids', /prednisolone|prednisone|dexamethasone|hydrocortisone|deflazacort|methylprednisolone|betamethasone/],
 ['Hormones', /oxytocin|progesterone|estradiol|testosterone|desmopressin|somatropin/],
 ['Vitamins and minerals', /vitamin|ascorbic acid|cholecalciferol|ergocalciferol|calcium|zinc|magnesium|potassium chloride|multivitamin/],
 ['Metabolic medicines', /allopurinol|febuxostat|colchicine|orlistat/],
]

export function classifyDemoMedicine(genericName = '', brandName = '', dosageForm = '') {
 const source = `${genericName} ${brandName} ${dosageForm}`.toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '')
 for (const [label, pattern] of rules) if (pattern.test(source)) return label
 return 'Other / Needs review'
}

export function groupForDemoClass(label: string) {
 return DEMO_MEDICINE_GROUPS.find(group => (group.children as readonly string[]).includes(label))?.name || 'Other medicine groups'
}
