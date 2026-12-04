import { Typography, Box, IconButton, Stack } from "@mui/material";
import "./App.css";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  changeExecutingAppPath,
  checkExecutigAppVersion,
  checkGithubLatestVersion,
  getExecutingAppPath,
  getSelectedStrategy,
  setNewSelectedStrategy,
} from "./api/settingsApi";
import LaunchPage from "./launch/LaunchPage";
import { isProcessRunning, listBatScripts } from "./api/executingAppApi";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useDebouncedCallback } from "./useDebouncedCallback";
import SettingsPage from "./SettingsPage";
import SettingsIcon from "@mui/icons-material/Settings";
// import TestComponent from "./TestComponent";

export type SelectedPage = "default" | "launch" | "settings";

function App() {
  const [launchDisabled, setLaunchDisabled] = useState<boolean>(false);
  const [selectedStrategyIndex, setSelectedStrategyIndex] = useState<
    number | null
  >(null);
  const [selectedPage, setSelectedPage] = useState<SelectedPage>("launch");

  const getGithubVersionQuery = useQuery({
    queryKey: ["github-version"],
    queryFn: () => checkGithubLatestVersion(),
    staleTime: Infinity,
  });

  const getExecPathQuery = useQuery({
    queryKey: ["exec-path"],
    queryFn: () => getExecutingAppPath(),
  });

  const setExecPathMutation = useMutation({
    mutationFn: (newExecPath: string) => changeExecutingAppPath(newExecPath),
  });

  const zCurrentVersionQuery = useQuery({
    queryKey: ["z-current-version", getExecPathQuery.data],
    queryFn: () => checkExecutigAppVersion(),
    enabled: !!getExecPathQuery.data,
    retry: false,
  });

  const getStrategyListQuery = useQuery({
    queryFn: () => listBatScripts(),
    queryKey: ["strategy-list", getExecPathQuery.data],
  });

  const isProcessRunningQuery = useQuery({
    queryFn: () => isProcessRunning(),
    queryKey: ["is-proc-runs", getExecPathQuery.data],
  });

  //Load and set initial selected strategy with useEffect
  const getSelectedStrategyQuery = useQuery({
    queryKey: ["selected-strategy"],
    queryFn: () => getSelectedStrategy(),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (
      loadedStrategies === null ||
      getSelectedStrategyQuery.data === undefined
    ) {
      return;
    }

    const index = loadedStrategies.indexOf(getSelectedStrategyQuery.data);
    if (index >= 0) {
      setSelectedStrategyIndex(index);
    }
  }, [getSelectedStrategyQuery.data]);

  //Save selected strategy in app state
  const setNewSelectedStrategyMutation = useMutation({
    mutationFn: (newStrategy: string) => setNewSelectedStrategy(newStrategy),
  });

  const loadedStrategies = getStrategyListQuery.isSuccess
    ? getStrategyListQuery.data
    : null;

  const onStrategyClick = (index: number) => {
    setSelectedStrategyIndex(index);
    if (loadedStrategies === null || loadedStrategies.length <= index) {
      return;
    }

    setNewSelectedStrategyMutation.mutate(loadedStrategies[index]);
  };

  const timedLaunchCallback = useDebouncedCallback(
    () => {
      isProcessRunningQuery.refetch();
      setLaunchDisabled(false);
    },
    5000,
    () => {
      setLaunchDisabled(true);
    },
  );

  //Updating path with delay
  const onSettingsChange_1 = useDebouncedCallback(
    (_: string | undefined) => {
      getExecPathQuery.refetch();
    },
    300,
    (newPath: string | undefined) => {
      if (newPath === undefined) {
        newPath = getExecPathQuery.data ?? "";
      }

      setExecPathMutation.mutate(newPath);
      onSettingsChange_2();
    },
  );

  //Updating data on path change
  const onSettingsChange_2 = useDebouncedCallback(() => {
    zCurrentVersionQuery.refetch();
    getStrategyListQuery.refetch();
  }, 500);

  //On window focus event
  useEffect(() => {
    const currentWindow = getCurrentWindow();
    const unlistenPromise = currentWindow.onFocusChanged(
      ({ payload: focused }) => {
        if (focused) {
          isProcessRunningQuery.refetch();
        }
      },
    );

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  return (
    <main className="main-container">
      <Box
        sx={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          width: "100%",
          p: 1,
        }}
      >
        <Stack direction="row" sx={{ gap: 2 }}>
          <Typography>
            {zCurrentVersionQuery.data
              ? `version: ${zCurrentVersionQuery.data}`
              : "version: ?.?.?"}
          </Typography>
          <Typography>
            {getGithubVersionQuery.data
              ? `version: ${getGithubVersionQuery.data}`
              : "version: ?.?.?"}
          </Typography>
        </Stack>
        <IconButton onClick={() => setSelectedPage("settings")}>
          <SettingsIcon fontSize="large" />
        </IconButton>
      </Box>
      {(selectedPage === "launch" || selectedPage === "default") &&
        getStrategyListQuery.data && (
          <LaunchPage
            strategies={loadedStrategies}
            selectedStrategyIndex={selectedStrategyIndex}
            isRunning={
              isProcessRunningQuery.isSuccess && isProcessRunningQuery.data
            }
            isLaunchDisabled={launchDisabled}
            onStrategyClick={onStrategyClick}
            onSuccessfullLaunch={timedLaunchCallback}
          />
        )}
      {selectedPage === "settings" && (
        <SettingsPage
          currentExecVersion={zCurrentVersionQuery.data}
          githubVersion={getGithubVersionQuery.data}
          onApplicationUpdated={() => onSettingsChange_1(getExecPathQuery.data)}
          executablePath={getExecPathQuery.data}
          isProcessRunning={isProcessRunningQuery.data}
          onPathChange={onSettingsChange_1}
          onClose={() => setSelectedPage("default")}
        />
      )}
    </main>
  );
}

export default App;
