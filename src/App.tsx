import { Typography, Box, IconButton, Stack, Button } from "@mui/material";
import "./App.css";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  changeExecutingAppPath,
  checkExecutigAppVersion,
  checkGithubLatestVersion,
  getExecutingAppPath,
  getSelectedStrategy,
  getStrategyUsesList,
  increaseStrategyUses,
  setNewSelectedStrategy,
} from "./api/settingsApi";
import LaunchPage from "./LaunchPage";
import { isProcessRunning, listBatScripts } from "./api/executingAppApi";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useDebouncedCallback } from "./useDebouncedCallback";
import SettingsPage from "./SettingsPage";
import SettingsIcon from "@mui/icons-material/Settings";
import { isEarlierVersion } from "./utils";
import CloseIcon from "@mui/icons-material/Close";
import appIcon from "../src-tauri/icons/128x128.png";

export type SelectedPage = "default" | "launch" | "settings";

const appWindow = getCurrentWindow();

export default function App() {
  const [strategies, setStrategies] = useState<string[] | null>(null);
  const [launchDisabled, setLaunchDisabled] = useState<boolean>(false);
  const [selectedStrategyIndex, setSelectedStrategyIndex] = useState<
    number | null
  >(null);
  const [openSettings, setOpenSettings] = useState<boolean>(false);
  const [killrelaunchProcessDisabled, setKillrelaunchProcessDisabled] =
    useState(false);

  const handleClose = () => {
    appWindow.close();
  };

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

  //Load and set strategies
  const getStrategyListQuery = useQuery({
    queryFn: () => listBatScripts(),
    queryKey: ["strategy-list", getExecPathQuery.data],
  });

  const getStrategyUsesQuery = useQuery({
    queryFn: () => getStrategyUsesList(),
    queryKey: ["strategy-uses"],
    staleTime: Infinity,
  });

  useEffect(() => {
    if (getStrategyListQuery?.data && getStrategyListQuery.data.length > 0) {
      const usesMap = getStrategyUsesQuery.data
        ? new Map(
            getStrategyUsesQuery.data.map((s) => [
              s.strategyName,
              s.strategyUses,
            ]),
          )
        : new Map();

      setStrategies(
        [...getStrategyListQuery.data].sort(
          (a, b) => (usesMap.get(b) ?? 0) - (usesMap.get(a) ?? 0),
        ),
      );
    }
  }, [getStrategyListQuery.data, getStrategyUsesQuery.data]);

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
    if (strategies === null || getSelectedStrategyQuery.data === undefined) {
      return;
    }

    const index = strategies.indexOf(getSelectedStrategyQuery.data);
    if (index >= 0) {
      setSelectedStrategyIndex(index);
    }
  }, [getSelectedStrategyQuery.data, strategies]);

  //Save selected strategy in app state
  const setNewSelectedStrategyMutation = useMutation({
    mutationFn: (newStrategy: string) => setNewSelectedStrategy(newStrategy),
  });

  const onStrategyClick = (index: number) => {
    setSelectedStrategyIndex(index);

    if (strategies !== null) {
      setNewSelectedStrategyMutation.mutate(strategies[index]);
    }
  };

  const increaseStrategyUsesMutation = useMutation({
    mutationFn: (strategy: string) => increaseStrategyUses(strategy),
  });

  //Set button inactive on scrip run and save strategy uses
  const timedLaunchCallback = useDebouncedCallback(
    () => {
      isProcessRunningQuery.refetch();
      setLaunchDisabled(false);
    },
    5000,
    () => {
      setLaunchDisabled(true);

      if (
        strategies === null ||
        selectedStrategyIndex === null ||
        strategies.length <= selectedStrategyIndex
      ) {
        return;
      }
      increaseStrategyUsesMutation.mutate(strategies[selectedStrategyIndex]);
    },
  );

  const timedKillRelaunchCallback = useDebouncedCallback(
    () => {
      isProcessRunningQuery.refetch();
      setLaunchDisabled(false);
      setKillrelaunchProcessDisabled(false);
    },
    4000,
    () => {
      setLaunchDisabled(true);
      setKillrelaunchProcessDisabled(true);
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

  const isUpdatable = useMemo(() => {
    return isEarlierVersion(
      zCurrentVersionQuery.data,
      getGithubVersionQuery.data,
    );
  }, [zCurrentVersionQuery.data, getGithubVersionQuery.data]);

  return (
    <main className="main-container">
      <Box
        data-tauri-drag-region
        sx={{
          height: 35,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pl: 2,
          userSelect: "none",
          borderBottom: "1px solid",
          borderColor: "light.main",
        }}
      >
        <Stack
          direction="row"
          sx={{
            gap: 1,
            textAlign: "center",
          }}
        >
          <img src={appIcon} alt="App icon" width={20} height={20} />
          <Typography
            variant="caption"
            data-tauri-drag-region
            sx={{ fontWeight: 600, mt: 0.3 }}
          >
            ZUI
          </Typography>
        </Stack>

        <Box>
          <Button
            variant="text"
            onClick={handleClose}
            sx={{
              backgroundColor: "#971c1c",
              borderRadius: 0,
            }}
          >
            <CloseIcon fontSize="medium" />{" "}
          </Button>
        </Box>
      </Box>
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
              ? `Версия: ${zCurrentVersionQuery.data}`
              : "Версия: ?.?.?"}
          </Typography>
          <Typography>
            {getGithubVersionQuery.data
              ? `Версия на Github: ${getGithubVersionQuery.data}`
              : "Версия на Github: ?.?.?"}
          </Typography>
          {isUpdatable && (
            <Box>
              <Typography
                sx={{ px: 1, backgroundColor: "#099809", borderRadius: 1.5 }}
              >
                Доступно обновление
              </Typography>
            </Box>
          )}
        </Stack>
        <IconButton onClick={() => setOpenSettings(true)}>
          <SettingsIcon fontSize="large" />
        </IconButton>
      </Box>
      {getStrategyListQuery.data && (
        <LaunchPage
          strategies={strategies}
          selectedStrategyIndex={selectedStrategyIndex}
          isRunning={
            isProcessRunningQuery.isSuccess && isProcessRunningQuery.data
          }
          isLaunchDisabled={launchDisabled}
          killrelaunchProcessDisabled={killrelaunchProcessDisabled}
          onStrategyClick={onStrategyClick}
          onSuccessfullLaunch={timedLaunchCallback}
          onSuccessfullKillRelaunch={timedKillRelaunchCallback}
        />
      )}
      {openSettings && (
        <SettingsPage
          currentExecVersion={zCurrentVersionQuery.data}
          githubVersion={getGithubVersionQuery.data}
          onApplicationUpdated={() => onSettingsChange_1(getExecPathQuery.data)}
          executablePath={getExecPathQuery.data}
          isProcessRunning={isProcessRunningQuery.data}
          onPathChange={onSettingsChange_1}
          onClose={() => setOpenSettings(false)}
        />
      )}
    </main>
    // </div>
  );
}
