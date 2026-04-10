import express from 'express';
import multer from 'multer';
import XLSX from 'xlsx';
import { stringify } from 'csv-stringify/sync';
import drugKB from '../data/drug_kb.json' with { type: 'json' };
import diseaseSynonyms from '../data/disease_synonyms.json' with { type: 'json' };

const upload = multer({ storage: multer.memoryStorage() });
const router = express.Router();

let latestResults = [];

const normalize = (text) =>
  String(text ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s\-_/（）()]/g, '');

const findInLocalKB = (drugRaw) => {
  const key = normalize(drugRaw);
  for (const [canonical, payload] of Object.entries(drugKB)) {
    const aliases = [canonical, ...(payload.aliases ?? [])].map(normalize);
    if (aliases.includes(key)) {
      return {
        drug: drugRaw,
        inferences: payload.indications
      };
    }
  }
  return null;
};

const fetchPublicDrugText = async (drugRaw) => {
  // Layer2 extension point: replace with production crawler/search API (Baidu Baike, NMPA leaflet, etc.)
  const candidates = [drugRaw, `${drugRaw} 说明书`, `${drugRaw} 药品`];
  for (const query of candidates) {
    const url = `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
    try {
      const resp = await fetch(url, { headers: { 'User-Agent': 'DrugInferencePrototype/1.0' } });
      if (!resp.ok) continue;
      const json = await resp.json();
      if (json.extract && typeof json.extract === 'string') {
        return json.extract;
      }
    } catch {
      // ignore network failures
    }
  }
  return '';
};

const inferFromText = (drugRaw, text) => {
  if (!text) return [];
  const lowered = text.toLowerCase();

  const hits = diseaseSynonyms
    .map((entry) => {
      const matchCount = entry.keywords.filter((kw) => lowered.includes(kw.toLowerCase())).length;
      if (!matchCount) return null;
      return {
        disease_name: entry.disease_name,
        icd10: entry.icd10,
        confidence: Number(Math.min(0.88, 0.58 + matchCount * 0.1).toFixed(2)),
        source: 'layer2_publicText_keyword',
        evidence: text.slice(0, 240),
        level: 2
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  if (hits.length) {
    return hits;
  }

  return [
    {
      disease_name: 'Unknown indication (mock)',
      icd10: 'Z99.9',
      confidence: 0.45,
      source: 'layer3_fallback',
      evidence: text.slice(0, 240) || `No trusted indication extracted for ${drugRaw}.`,
      level: 3
    }
  ];
};

const inferDrug = async (drugRaw) => {
  const local = findInLocalKB(drugRaw);
  if (local) return local;

  const publicText = await fetchPublicDrugText(drugRaw);
  const inferred = inferFromText(drugRaw, publicText);

  return {
    drug: drugRaw,
    inferences: inferred.map((item) => ({
      disease: item.disease_name,
      icd10: item.icd10,
      confidence: item.confidence,
      evidenceSource: item.source,
      evidenceText: item.evidence,
      level: item.level
    }))
  };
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
    .slice(0, 200);

  res.json({ drugs });
});

router.get('/results', async (req, res) => {
  const drug = String(req.query.drug ?? '').trim();
  if (!drug) {
    res.status(400).json({ message: 'Query param drug is required' });
    return;
  }

  const result = await inferDrug(drug);
  latestResults = latestResults.filter((r) => r.drug !== drug);
  latestResults.push(result);
  res.json(result);
});

router.get('/export', (req, res) => {
  const format = String(req.query.format ?? 'csv').toLowerCase();

  const rows = latestResults.flatMap((result) =>
    result.inferences.map((item) => ({
      drug: result.drug,
      disease_name: item.disease,
      icd10: item.icd10,
      confidence: item.confidence,
      source: item.evidenceSource,
      level: item.level,
      evidence: item.evidenceText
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
