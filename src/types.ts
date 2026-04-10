export interface DiseaseInference {
  disease: string;
  icd10: string;
  confidence: number;
  evidenceSource: string;
  level: 1 | 2 | 3;
  evidenceText: string;
}

export interface DrugResult {
  drug: string;
  inferences: DiseaseInference[];
}
