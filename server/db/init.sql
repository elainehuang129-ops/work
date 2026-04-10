-- SQLite initialization script (extension-ready)
CREATE TABLE IF NOT EXISTS drug_indications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drug_name TEXT NOT NULL,
  alias TEXT,
  disease_name TEXT NOT NULL,
  icd10 TEXT NOT NULL,
  evidence TEXT,
  source TEXT DEFAULT 'layer1_localDB',
  level INTEGER DEFAULT 1,
  confidence REAL DEFAULT 0.8
);

INSERT INTO drug_indications (drug_name, alias, disease_name, icd10, evidence, source, level, confidence) VALUES
('donepezil', '多奈哌齐', '阿尔茨海默病', 'G30', '用于轻度、中度及重度阿尔茨海默病相关痴呆的症状治疗。', 'layer1_localDB', 1, 0.96),
('memantine', '美金刚', '阿尔茨海默病', 'G30', '用于中重度阿尔茨海默病患者治疗。', 'layer1_localDB', 1, 0.93),
('metformin', '二甲双胍', '2型糖尿病', 'E11.9', '用于改善2型糖尿病患者血糖控制。', 'layer1_localDB', 1, 0.95),
('atorvastatin', '阿托伐他汀', '高脂血症', 'E78.5', '用于原发性高胆固醇血症和混合型高脂血症。', 'layer1_localDB', 1, 0.94),
('losartan', '氯沙坦', '原发性高血压', 'I10', '用于治疗高血压。', 'layer1_localDB', 1, 0.92);
