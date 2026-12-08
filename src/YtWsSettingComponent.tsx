import {
  Alert,
  Box,
  Button,
  DialogContent,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  Radio,
  RadioGroup,
  Snackbar,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import {
  getYoutubeWsMode,
  setYoutubeWsMode,
  YoutubeWSMode,
} from "./api/ytwsApi";
import { useMutation, useQuery } from "@tanstack/react-query";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import HelpInfoComponent from "./HelpInfoComponent";

export default function YtWsSettingComponent() {
  const [selectedMode, setSelectedMode] = useState<YoutubeWSMode>("Disabled");
  const [prevSelectedMode, setPrevSelectedMode] =
    useState<YoutubeWSMode | null>(null);
  const [openAlert, setOpenAlert] = useState<boolean>(false);
  const [openHelp, setOpenHelp] = useState(false);

  const handleDialogOnClose = () => {
    setOpenHelp(false);
  };

  const handleHelpButtonClick = () => {
    setOpenHelp(!openHelp);
  };

  const ytwsModeQuery = useQuery({
    queryFn: () => getYoutubeWsMode(),
    queryKey: ["ytws-mode"],
  });

  useEffect(() => {
    if (ytwsModeQuery.data) {
      setSelectedMode(ytwsModeQuery.data);
      setPrevSelectedMode(ytwsModeQuery.data);
    }
  }, [ytwsModeQuery.data]);

  const setYtwsModeMutation = useMutation({
    mutationFn: (mode: YoutubeWSMode) => setYoutubeWsMode(mode),
  });

  const handleRadioCheck = (
    event: React.ChangeEvent<HTMLInputElement, Element>,
    _: boolean,
  ) => {
    setSelectedMode(event.target.value as YoutubeWSMode);
  };

  const handleSaveClick = () => {
    if (selectedMode !== prevSelectedMode) {
      setYtwsModeMutation.mutate(selectedMode);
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
              Youtube WS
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
              value="WsFake"
              control={
                <Radio
                  checked={selectedMode === "WsFake"}
                  onChange={handleRadioCheck}
                />
              }
              label="WsFake"
            />
            <FormControlLabel
              value="WsDisorder"
              control={
                <Radio
                  checked={selectedMode === "WsDisorder"}
                  onChange={handleRadioCheck}
                />
              }
              label="WsDisorder"
            />
            <FormControlLabel
              value="WsDisorder2"
              control={
                <Radio
                  checked={selectedMode === "WsDisorder2"}
                  onChange={handleRadioCheck}
                />
              }
              label="WsDisorder2"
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
      </Box>
    </>
  );
}

function HelpContent() {
  return (
    <>
      <DialogContent sx={{ px: 5 }}>
        <Typography sx={{ whiteSpace: "pre-wrap" }}>
          {`Позволяет изменять механизм обхода для googlevideo.com.

          - disabled: Полностью отключает профиль YouTube WS. Байпас для YouTube работать не будет.

          - ws-disorder (по умолчанию): Включает профиль с методом multidisorder. Пакеты отправляются в изменённом порядке, чтобы сбить с толку DPI, в то время как настоящий сервер YouTube правильно их пересоберёт.

          - ws-fake: Более агрессивный режим. Добавляет к multidisorder отправку фейковых пакетов (из четырёх нулевых байт), чтобы ещё сильнее запутать систему анализа трафика.

          - ws-disorder2: Альтернативный вариант disorder с другой стратегией позиционирования, что может быть эффективнее против некоторых видов DPI.`}
        </Typography>
        <Typography>
          - После изменения списков требуется перезапуск стратегии.
        </Typography>
      </DialogContent>
    </>
  );
}
