import {
  Alert,
  Box,
  Button,
  DialogContent,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  Radio,
  RadioGroup,
  Snackbar,
  Typography,
} from "@mui/material";
import { getIpsetMode, IPSetMode, setIpsetMode } from "./api/ipsetApi";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import HelpInfoComponent from "./HelpInfoComponent";

export default function IpSetSettings() {
  const [selectedMode, setSelectedMode] = useState<IPSetMode>("None");
  const [prevSelectedMode, setPrevSelectedMode] = useState<IPSetMode | null>(
    null,
  );
  const [openAlert, setOpenAlert] = useState<boolean>(false);
  const [openHelp, setOpenHelp] = useState(false);

  const handleDialogOnClose = () => {
    setOpenHelp(false);
  };

  const handleHelpButtonClick = () => {
    setOpenHelp(!openHelp);
  };

  const getIpSetModeQuery = useQuery({
    queryFn: () => getIpsetMode(),
    queryKey: ["get-ipset"],
  });

  useEffect(() => {
    if (getIpSetModeQuery.data) {
      setSelectedMode(getIpSetModeQuery.data);
      setPrevSelectedMode(getIpSetModeQuery.data);
    }
  }, [getIpSetModeQuery.data]);

  const setIpSetModeMutation = useMutation({
    mutationFn: (mode: IPSetMode) => setIpsetMode(mode),
  });

  const handleRadioCheck = (
    event: React.ChangeEvent<HTMLInputElement, Element>,
    _: boolean,
  ) => {
    setSelectedMode(event.target.value as IPSetMode);
  };

  const handleSaveClick = () => {
    if (selectedMode !== prevSelectedMode) {
      setIpSetModeMutation.mutate(selectedMode);
      setPrevSelectedMode(selectedMode);
      setOpenAlert(true);
    }
  };

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          px: 2,
          py: 2,
        }}
      >
        <Grid container sx={{ width: "100%" }}>
          <Grid size={2}>
            <IconButton onClick={handleHelpButtonClick} sx={{ m: 0, p: 0 }}>
              <QuestionMarkIcon
                sx={{ border: "1px solid", borderRadius: "50%", fontSize: 25 }}
              />
            </IconButton>
            <HelpInfoComponent open={openHelp} onClose={handleDialogOnClose}>
              <HelpContent />
            </HelpInfoComponent>
          </Grid>
          <Grid size={8}>
            <Typography
              variant="h5"
              sx={{ textAlign: "center", fontWeight: 700, mb: 2 }}
            >
              IP Set
            </Typography>
          </Grid>
        </Grid>
        <FormControl component="fieldset">
          <RadioGroup row>
            <FormControlLabel
              value="None"
              control={
                <Radio
                  checked={selectedMode === "None"}
                  onChange={handleRadioCheck}
                />
              }
              label="None"
            />
            <FormControlLabel
              value="Any"
              control={
                <Radio
                  checked={selectedMode === "Any"}
                  onChange={handleRadioCheck}
                />
              }
              label="Any"
            />
            <FormControlLabel
              value="Loaded"
              control={
                <Radio
                  checked={selectedMode === "Loaded"}
                  onChange={handleRadioCheck}
                />
              }
              label="Loaded"
            />
          </RadioGroup>
        </FormControl>
        <Button
          variant="contained"
          sx={{ mt: 2 }}
          onClick={handleSaveClick}
          disabled={selectedMode === prevSelectedMode}
        >
          Сохранить
        </Button>
      </Box>

      <Snackbar
        open={openAlert}
        autoHideDuration={5000}
        onClose={() => setOpenAlert(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="warning" onClose={() => setOpenAlert(false)}>
          Чтобы изменения вступили в силу - перезапустите стратегию
        </Alert>
      </Snackbar>
    </>
  );
}

function HelpContent() {
  return (
    <>
      <DialogContent sx={{ px: 5 }}>
        <Typography>
          Позволяет включать/отключать фильтрацию трафика, идущего через ip,
          которые находятся в папке lists. Не влияет на списки из файлов с
          суффиксом user, которые загружаются всегда (по крайней мере для
          стратегий "general").
        </Typography>
        <Typography>
          Изменения вступают в силу после перезагрузки стратегии
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Typography sx={{ whiteSpace: "pre-wrap" }}>
          {`Варианты:\n- any: фильтр трафика не затрагивается ip из списков ipset. Весь трафик фильтруется.\n - none: фильт трафика по ip не используется.\n- loaded: фильтр трафика идет по спискам ip из ipset.`}
        </Typography>
      </DialogContent>
    </>
  );
}
