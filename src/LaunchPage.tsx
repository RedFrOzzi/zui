import {
  Alert,
  Box,
  Button,
  List,
  ListItemButton,
  ListItemText,
  Snackbar,
  Stack,
} from "@mui/material";
import { useState } from "react";
import {
  killProcess,
  relaunchScript,
  runBatScript,
} from "./api/executingAppApi";
import { useMutation } from "@tanstack/react-query";

interface LaunchPageProps {
  strategies: string[] | null;
  selectedStrategyIndex: number | null;
  isRunning: boolean;
  isLaunchDisabled: boolean;
  killrelaunchProcessDisabled: boolean;
  onStrategyClick: (index: number) => void;
  onSuccessfullLaunch: () => void;
  onSuccessfullKillRelaunch: () => void;
}

export default function LaunchPage({
  strategies,
  selectedStrategyIndex,
  isRunning,
  isLaunchDisabled,
  killrelaunchProcessDisabled,
  onStrategyClick,
  onSuccessfullLaunch,
  onSuccessfullKillRelaunch,
}: LaunchPageProps) {
  const [openLaunchAlert, setOpenLaunchAlert] = useState(false);
  const [openKillProcessAlert, setOpenKillProcessAlert] = useState(false);
  const [openRelaunchProcessAlert, setOpenRelaunchProcessAlert] =
    useState(false);

  const runScriptMutation = useMutation({
    mutationFn: (name: string) => runBatScript(name),
    onError: (_) => setOpenLaunchAlert(true),
    onSuccess: () => onSuccessfullLaunch(),
  });

  const killProcessMutation = useMutation({
    mutationFn: () => killProcess(),
    mutationKey: ["kill-process"],
    onError: (_) => setOpenKillProcessAlert(true),
    onSuccess: (data) => {
      if (data === false) {
        setOpenKillProcessAlert(true);
      } else {
        onSuccessfullKillRelaunch();
      }
    },
  });

  const relaunchScriptMutation = useMutation({
    mutationFn: (scriptName: string) => relaunchScript(scriptName),
    mutationKey: ["relaunch-process"],
    onError: (_) => setOpenRelaunchProcessAlert(true),
    onSuccess: (data) => {
      if (data === false) {
        setOpenRelaunchProcessAlert(true);
      } else {
        onSuccessfullKillRelaunch();
      }
    },
  });

  const onLaunchClick = () => {
    if (
      strategies &&
      selectedStrategyIndex !== null &&
      selectedStrategyIndex < strategies.length
    )
      runScriptMutation.mutate(strategies[selectedStrategyIndex]);
  };

  const onRelaunchClick = () => {
    if (
      strategies &&
      selectedStrategyIndex !== null &&
      selectedStrategyIndex < strategies.length
    ) {
      relaunchScriptMutation.mutate(strategies[selectedStrategyIndex]);
    }
  };

  const killProcessAlertMessage = killProcessMutation.isError
    ? killProcessMutation.error.message
    : killProcessMutation.isSuccess && killProcessMutation.data === false
      ? "Не удалось остановить процесс. Возможно приложение запущено не от администратора."
      : "";

  const relaunchScriptAlertMessage = relaunchScriptMutation.isError
    ? relaunchScriptMutation.error.message
    : relaunchScriptMutation.isSuccess && relaunchScriptMutation.data === false
      ? "Не удалось перезапустить процесс. Возможно приложение запущено не от администратора."
      : "";

  return (
    <>
      <Stack sx={{ width: "100%", alignItems: "center", mt: 2 }}>
        {!isRunning && (
          <Button
            variant="contained"
            size="large"
            onClick={() => onLaunchClick()}
            disabled={
              isLaunchDisabled ||
              strategies === null ||
              strategies.length === 0 ||
              selectedStrategyIndex === null
            }
            sx={{ fontSize: 30, fontWeight: 600 }}
          >
            Запустить
          </Button>
        )}
        {isRunning && strategies !== null && strategies.length > 0 && (
          <Stack direction="row" sx={{ gap: 3 }}>
            <Button
              variant="contained"
              size="large"
              disabled={killrelaunchProcessDisabled}
              onClick={() => onRelaunchClick()}
              sx={{
                fontSize: 30,
                fontWeight: 500,
                bgcolor: "warning.main",
              }}
            >
              Перезапустить
            </Button>
            <Button
              variant="contained"
              size="large"
              disabled={killrelaunchProcessDisabled}
              onClick={() =>
                killProcessMutation.mutate(import.meta.env.VITE_PROCESS_NAME)
              }
              sx={{ fontSize: 30, fontWeight: 500, bgcolor: "error.main" }}
            >
              Остановить
            </Button>
          </Stack>
        )}
        <Box
          sx={{
            width: "60%",
            height: "60svh",
            mt: 5,
            p: 1,
            bgcolor: "darkblue.main",
            borderRadius: 1,
            boxShadow: 5,
          }}
        >
          <List
            sx={{
              maxHeight: "100%",
              overflowY: "auto",
              scrollbarWidth: "thin",
              scrollbarColor: (theme) =>
                `${theme.palette.primary.main} transparent`,
              "&::-webkit-scrollbar": { width: 8 },
              "&::-webkit-scrollbar-track": { background: "transparent" },
              "&::-webkit-scrollbar-thumb": {
                backgroundColor: (theme) => theme.palette.primary.main,
                borderRadius: 4,
              },
              "&::-webkit-scrollbar-thumb:hover": {
                backgroundColor: (theme) => theme.palette.primary.main,
              },
            }}
          >
            {strategies?.map((strategy, index) => {
              return (
                <Strategy
                  key={strategy}
                  id={index}
                  name={strategy}
                  onItemClick={onStrategyClick}
                  isSelected={selectedStrategyIndex === index}
                />
              );
            })}
          </List>
        </Box>
      </Stack>
      <Snackbar
        open={openLaunchAlert}
        autoHideDuration={3000}
        onClose={() => setOpenLaunchAlert(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="error" onClose={() => setOpenLaunchAlert(false)}>
          {runScriptMutation.isError && runScriptMutation.error.message}
        </Alert>
      </Snackbar>

      <Snackbar
        open={openKillProcessAlert}
        autoHideDuration={3000}
        onClose={() => setOpenKillProcessAlert(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="error" onClose={() => setOpenKillProcessAlert(false)}>
          {killProcessAlertMessage}
        </Alert>
      </Snackbar>

      <Snackbar
        open={openRelaunchProcessAlert}
        autoHideDuration={3000}
        onClose={() => setOpenRelaunchProcessAlert(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="error"
          onClose={() => setOpenRelaunchProcessAlert(false)}
        >
          {relaunchScriptAlertMessage}
        </Alert>
      </Snackbar>
    </>
  );
}

interface StrategyProps {
  id: number;
  name: string;
  isSelected: boolean;
  onItemClick: (id: number) => void;
}

function Strategy({ id, name, isSelected, onItemClick }: StrategyProps) {
  return (
    <ListItemButton selected={isSelected} onClick={() => onItemClick(id)}>
      <ListItemText>{name}</ListItemText>
    </ListItemButton>
  );
}
