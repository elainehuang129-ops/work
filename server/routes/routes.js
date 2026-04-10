import express from 'express';
import multer from 'multer';
import XLSX from 'xlsx';
import { stringify } from 'csv-stringify/sync';
import mockData from '../mock/mockData.json' with { type: 'json' };

const upload = multer({ storage: multer.memoryStorage() });
const router = express.Router();

const inferForDrug = (drug) => {
  const exact = mockData[drug];
  if (exact) return exact;
  return [
    {
      disease: 'Unknown indication (mock)',
      icd10: 'Z99.9',
      confidence: 0.55,
      evidenceSource: 'Mock fallback model',
      level: 3,
      evidenceText:
        'No direct mapping found in mock database. This placeholder response should be replaced by ML inference pipeline.'
    }
  ];
};

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ message: 'No file uploaded.' });
    return;
  }

  const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

  const drugs = rows
    .flat()
    .map((cell) => String(cell ?? '').trim())
    .filter(Boolean)
    .slice(0, 100);

  res.json({ drugs });
});

router.get('/results', (req, res) => {
  const drug = String(req.query.drug ?? '').trim();
  if (!drug) {
    res.status(400).json({ message: 'Query param drug is required' });
    return;
  }

  // Extension point: replace inferForDrug with Python/ML service call.
  res.json({ drug, inferences: inferForDrug(drug) });
});

router.get('/export', (req, res) => {
  const format = String(req.query.format ?? 'csv').toLowerCase();
  const rows = Object.entries(mockData).flatMap(([drug, inferences]) =>
    inferences.map((item) => ({
      drug,
      disease: item.disease,
      icd10: item.icd10,
      confidence: item.confidence,
      evidenceSource: item.evidenceSource,
      level: item.level,
      evidenceText: item.evidenceText
    }))
  );

  if (format === 'xlsx') {
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inferences');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="drug-inference-export.xlsx"');
    res.send(buffer);
    return;
  }

  const csv = stringify(rows, { header: true });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="drug-inference-export.csv"');
  res.send(csv);
});

export default router;
