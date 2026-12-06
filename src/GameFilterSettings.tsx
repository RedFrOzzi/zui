import {
  Alert,
  Box,
  Button,
  FormControl,
  FormControlLabel,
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

export default function GameFilterSettings() {
  const [selectedMode, setSelectedMode] = useState<GameFilterMode>("Disabled");
  const [prevSelectedMode, setPrevSelectedMode] =
    useState<GameFilterMode | null>(null);
  const [openAlert, setOpenAlert] = useState<boolean>(false);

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
          px: 5,
          py: 2,
        }}
      >
        <Typography
          variant="h5"
          sx={{ textAlign: "center", fontWeight: 700, mb: 2 }}
        >
          Game Filter
        </Typography>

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
        <Button variant="contained" sx={{ mt: 2 }} onClick={handleSaveClick}>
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
