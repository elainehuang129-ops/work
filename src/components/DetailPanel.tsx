import { Box, Divider, Drawer, List, ListItem, ListItemText, Typography } from '@mui/material';
import { DrugResult } from '../types';

interface DetailPanelProps {
  data: DrugResult | null;
  open: boolean;
  onClose: () => void;
}

const DetailPanel = ({ data, open, onClose }: DetailPanelProps) => (
  <Drawer anchor="right" open={open} onClose={onClose}>
    <Box sx={{ width: { xs: 320, sm: 440 }, p: 2 }} role="presentation">
      <Typography variant="h6" gutterBottom>
        {data?.drug ?? 'Drug Details'}
      </Typography>
      <Divider sx={{ mb: 1 }} />
      <List>
        {data?.inferences.map((item, idx) => (
          <Box key={`${item.icd10}-${idx}`} sx={{ mb: 1.5 }}>
            <ListItem alignItems="flex-start" sx={{ px: 0 }}>
              <ListItemText
                primary={`${item.disease} (${item.icd10})`}
                secondary={
                  <>
                    <Typography component="span" variant="body2" color="text.primary" display="block">
                      Confidence: {(item.confidence * 100).toFixed(1)}% | Level: {item.level}
                    </Typography>
                    <Typography component="span" variant="body2" display="block">
                      Source: {item.evidenceSource}
                    </Typography>
                    <Typography component="span" variant="body2" display="block">
                      Evidence: {item.evidenceText}
                    </Typography>
                  </>
                }
              />
            </ListItem>
            <Divider />
          </Box>
        ))}
      </List>
    </Box>
  </Drawer>
);

export default DetailPanel;
