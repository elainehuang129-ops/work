import {
  Alert,
  AppBar,
  Backdrop,
  Box,
  Button,
  CircularProgress,
  Container,
  CssBaseline,
  FormControlLabel,
  Paper,
  Snackbar,
  Stack,
  Switch,
  Toolbar,
  Typography,
  createTheme,
  ThemeProvider
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from 'chart.js';
import TableView from './components/TableView';
import DetailPanel from './components/DetailPanel';
import { DrugResult } from './types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const App = () => {
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [results, setResults] = useState<DrugResult[]>([]);
  const [selectedDrug, setSelectedDrug] = useState<string | null>(null);
  const [filterDisease, setFilterDisease] = useState('');
  const [filterIcd10, setFilterIcd10] = useState('');
  const [minConfidence, setMinConfidence] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const theme = useMemo(() => createTheme({ palette: { mode } }), [mode]);
  const selected = results.find((item) => item.drug === selectedDrug) ?? null;

  const chartData = {
    labels: selected?.inferences.map((item) => `${item.disease} (${item.icd10})`) ?? [],
    datasets: [
      {
        label: 'Confidence',
        data: selected?.inferences.map((item) => item.confidence) ?? [],
        borderWidth: 1,
        backgroundColor: 'rgba(25, 118, 210, 0.7)'
      }
    ]
  };

  const uploadFile = async (file: File) => {
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!uploadRes.ok) throw new Error('上传失败，请检查文件格式。');

      const uploadJson: { drugs: string[] } = await uploadRes.json();
      const all = await Promise.all(
        uploadJson.drugs.map(async (drug) => {
          const resultRes = await fetch(`/api/results?drug=${encodeURIComponent(drug)}`);
          if (!resultRes.ok) throw new Error(`药品查询失败: ${drug}`);
          return (await resultRes.json()) as DrugResult;
        })
      );
      setResults(all);
      setSelectedDrug(all[0]?.drug ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '发生未知错误。');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (format: 'csv' | 'xlsx') => {
    window.open(`/api/export?format=${format}`, '_blank');
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="sticky">
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="h6">Drug → Disease Inference Prototype</Typography>
          <FormControlLabel
            control={<Switch checked={mode === 'dark'} onChange={() => setMode(mode === 'dark' ? 'light' : 'dark')} />}
            label="Dark"
          />
        </Toolbar>
      </AppBar>

      <Container sx={{ py: 3 }} maxWidth="xl">
        <Paper sx={{ p: 2, mb: 2 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <Button variant="contained" component="label" disabled={loading}>
              Upload Excel/CSV
              <input
                hidden
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadFile(file);
                }}
              />
            </Button>
            <Button variant="outlined" onClick={() => handleExport('csv')} disabled={!results.length}>
              Export CSV
            </Button>
            <Button variant="outlined" onClick={() => handleExport('xlsx')} disabled={!results.length}>
              Export Excel
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ p: 2, mb: 2 }}>
          <TableView
            rows={results}
            selectedDrug={selectedDrug}
            onSelectDrug={setSelectedDrug}
            filterDisease={filterDisease}
            filterIcd10={filterIcd10}
            minConfidence={minConfidence}
            onFilterDiseaseChange={setFilterDisease}
            onFilterIcd10Change={setFilterIcd10}
            onMinConfidenceChange={setMinConfidence}
          />
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Confidence Distribution {selected ? `- ${selected.drug}` : ''}
          </Typography>
          <Box sx={{ height: 320 }}>
            <Bar
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: 0, max: 1 } }
              }}
            />
          </Box>
        </Paper>
      </Container>

      <DetailPanel data={selected} open={Boolean(selected)} onClose={() => setSelectedDrug(null)} />

      <Backdrop open={loading} sx={{ color: '#fff', zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress color="inherit" />
          <Typography>正在搜索药品知识库并推断疾病...</Typography>
        </Stack>
      </Backdrop>

      <Snackbar open={Boolean(error)} autoHideDuration={4000} onClose={() => setError('')}>
        <Alert severity="error" variant="filled" onClose={() => setError('')}>
          {error}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};

export default App;
