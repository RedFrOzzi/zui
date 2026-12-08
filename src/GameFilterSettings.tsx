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
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  GameFilterMode,
  getGameFilterMode,
  setGameFilterMode,
} from "./api/gameFilterApi";
import { useEffect, useState } from "react";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import HelpInfoComponent from "./HelpInfoComponent";

export default function GameFilterSettings() {
  const [selectedMode, setSelectedMode] = useState<GameFilterMode>("Disabled");
  const [prevSelectedMode, setPrevSelectedMode] =
    useState<GameFilterMode | null>(null);
  const [openAlert, setOpenAlert] = useState<boolean>(false);
  const [openHelp, setOpenHelp] = useState(false);

  const handleDialogOnClose = () => {
    setOpenHelp(false);
  };

  const handleHelpButtonClick = () => {
    setOpenHelp(!openHelp);
  };

  const getGameFilterModeQuery = useQuery({
    queryFn: () => getGameFilterMode(),
    queryKey: ["get-game-filter"],
  });

  useEffect(() => {
    if (getGameFilterModeQuery.data) {
      setSelectedMode(getGameFilterModeQuery.data);
      setPrevSelectedMode(getGameFilterModeQuery.data);
    }
  }, [getGameFilterModeQuery.data]);

  const setGameFilterModeMutation = useMutation({
    mutationFn: (mode: GameFilterMode) => setGameFilterMode(mode),
  });

  const handleRadioCheck = (
    event: React.ChangeEvent<HTMLInputElement, Element>,
    _: boolean,
  ) => {
    setSelectedMode(event.target.value as GameFilterMode);
  };

  const handleSaveClick = () => {
    if (selectedMode !== prevSelectedMode) {
      setGameFilterModeMutation.mutate(selectedMode);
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
              Game Filter
            </Typography>
          </Grid>
        </Grid>
        <FormControl component="fieldset">
          <RadioGroup row>
            <FormControlLabel
              value="Disabled"
              control={
                <Radio
                  checked={selectedMode === "Disabled"}
                  onChange={handleRadioCheck}
                />
              }
              label="Disabled"
            />
            <FormControlLabel
              value="Tcp"
              control={
                <Radio
                  checked={selectedMode === "Tcp"}
                  onChange={handleRadioCheck}
                />
              }
              label="Tcp"
            />
            <FormControlLabel
              value="Udp"
              control={
                <Radio
                  checked={selectedMode === "Udp"}
                  onChange={handleRadioCheck}
                />
              }
              label="Udp"
            />
            <FormControlLabel
              value="TcpAndUdp"
              control={
                <Radio
                  checked={selectedMode === "TcpAndUdp"}
                  onChange={handleRadioCheck}
                />
              }
              label="TcpAndUdp"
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
          Позволяет включать/отключать фильтрацию всего трафика, идущего через
          порты, типичные для игр.
        </Typography>
        <Typography>
          Изменения вступают в силу после перезагрузки стратегии
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Typography>
          Во включенном состоянии может ломать обыччный интернет трафик.
        </Typography>
      </DialogContent>
    </>
  );
}
