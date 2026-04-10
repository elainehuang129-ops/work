import { Box, Chip, MenuItem, Stack, TextField } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { DrugResult } from '../types';

interface TableViewProps {
  rows: DrugResult[];
  selectedDrug: string | null;
  onSelectDrug: (drug: string) => void;
  filterDisease: string;
  filterIcd10: string;
  minConfidence: number;
  onFilterDiseaseChange: (value: string) => void;
  onFilterIcd10Change: (value: string) => void;
  onMinConfidenceChange: (value: number) => void;
}

const confidenceOptions = [0, 0.5, 0.7, 0.8, 0.9];

const TableView = ({
  rows,
  selectedDrug,
  onSelectDrug,
  filterDisease,
  filterIcd10,
  minConfidence,
  onFilterDiseaseChange,
  onFilterIcd10Change,
  onMinConfidenceChange
}: TableViewProps) => {
  const flattenedRows = rows.flatMap((item) =>
    item.inferences.map((inference, idx) => ({
      id: `${item.drug}-${idx}`,
      drug: item.drug,
      disease: inference.disease,
      icd10: inference.icd10,
      confidence: inference.confidence,
      level: inference.level
    }))
  );

  const filteredRows = flattenedRows.filter(
    (r) =>
      r.disease.toLowerCase().includes(filterDisease.toLowerCase()) &&
      r.icd10.toLowerCase().includes(filterIcd10.toLowerCase()) &&
      r.confidence >= minConfidence
  );

  const columns: GridColDef[] = [
    { field: 'drug', headerName: 'Drug', flex: 1.1 },
    { field: 'disease', headerName: 'Disease', flex: 1.4 },
    { field: 'icd10', headerName: 'ICD-10', flex: 0.8 },
    {
      field: 'confidence',
      headerName: 'Confidence',
      flex: 0.8,
      type: 'number',
      valueFormatter: (value?: number) => `${Math.round((value ?? 0) * 100)}%`
    },
    {
      field: 'level',
      headerName: 'Level',
      flex: 0.7,
      renderCell: (params) => <Chip label={`L${params.value}`} size="small" color="primary" variant="outlined" />
    }
  ];

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={2}>
        <TextField
          label="Filter by disease"
          value={filterDisease}
          onChange={(e) => onFilterDiseaseChange(e.target.value)}
          fullWidth
        />
        <TextField
          label="Filter by ICD-10"
          value={filterIcd10}
          onChange={(e) => onFilterIcd10Change(e.target.value)}
          fullWidth
        />
        <TextField
          select
          label="Min confidence"
          value={minConfidence}
          onChange={(e) => onMinConfidenceChange(Number(e.target.value))}
          sx={{ minWidth: 180 }}
        >
          {confidenceOptions.map((value) => (
            <MenuItem key={value} value={value}>
              {Math.round(value * 100)}%
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      <DataGrid
        autoHeight
        rows={filteredRows}
        columns={columns}
        pageSizeOptions={[5, 10, 25]}
        initialState={{
          pagination: { paginationModel: { pageSize: 10, page: 0 } },
          sorting: { sortModel: [{ field: 'confidence', sort: 'desc' }] }
        }}
        onRowClick={(params) => onSelectDrug(params.row.drug)}
        getRowClassName={(params) => (selectedDrug === params.row.drug ? 'selected-drug-row' : '')}
      />
    </Box>
  );
};

export default TableView;
