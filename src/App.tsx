import { CircularProgress, Typography, Box } from "@mui/material";
import "./App.css";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  changeExecutingAppPath,
  checkExecutigAppVersion,
  getExecutingAppPath,
} from "./api/settingsApi";
import NewPathSelector from "./NewPathSelector";
import LaunchPage from "./launch/LaunchPage";
import { isProcessRunning, listBatScripts } from "./api/executingAppApi";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useDebouncedCallback } from "./useDebouncedCallback";
// import TestComponent from "./TestComponent";

function App() {
  const [zGuthubVersion, setZGuthubVersion] = useState<string | null>(null);
  const [launchDisabled, setLaunchDisabled] = useState<boolean>(false);
  const [selectedStrategyIndex, setSelectedStrategyIndex] = useState<
    number | null
  >(null);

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
  });

  const onPathNewSelection = (newPath: string) => {
    setExecPathMutation.mutate(newPath);
    getExecPathQuery.refetch();
  };

  const getStrategyListQuery = useQuery({
    queryFn: () => listBatScripts(),
    queryKey: ["strategy-list"],
  });

  const isProcessRunningQuery = useQuery({
    queryFn: () => isProcessRunning(import.meta.env.VITE_PROCESS_NAME),
    queryKey: ["is-proc-runs"],
  });

  const loadedStrategies = getStrategyListQuery.isSuccess
    ? getStrategyListQuery.data
    : null;

  const onStrategyClick = (index: number) => {
    setSelectedStrategyIndex(index);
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
      <Box sx={{ justifyContent: "left", width: "100%", p: 1 }}>
        <Typography>
          {zCurrentVersionQuery.data
            ? `version: ${zCurrentVersionQuery.data}`
            : "version: ?.?.?"}
        </Typography>
      </Box>
      {/* {!getExecPathQuery.data && (
        <NewPathSelector onPathChange={onPathNewSelection} />
      )} */}
      {getStrategyListQuery.data && (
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
    </main>
  );
}

export default App;
