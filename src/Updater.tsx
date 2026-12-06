import { useMutation, useQuery } from "@tanstack/react-query";
import {
  downloadAndExtractLatestArchive,
  FetchProgress,
} from "./api/githubApi";
import { getDownloadDirectoryPath, updateProgramFiles } from "./api/updateApi";
import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  LinearProgress,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import ChangeCircleIcon from "@mui/icons-material/ChangeCircle";
import { killProcess } from "./api/executingAppApi";
import { isEarlierVersion } from "./utils";

interface UpdaterProps {
  currentExecVersion: string | undefined;
  githubVersion: string | undefined;
  executableDirectoryPath: string | undefined;
  isProcessRunning: boolean | undefined;
  onUpdated: () => void;
}

interface ErrorAlertState {
  shouldOpenAlert: boolean;
  error?: string;
}

export default function Updater({
  currentExecVersion,
  githubVersion,
  executableDirectoryPath,
  isProcessRunning,
  onUpdated,
}: UpdaterProps) {
  const owner = import.meta.env.VITE_GITHUB_REPO_OWNER;
  const repo = import.meta.env.VITE_GITHUB_REPO;

  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [openErrorAlers, setOpenErrorAlers] = useState<ErrorAlertState>({
    shouldOpenAlert: false,
  });
  const [acceptResponsibility, setAcceptResponsibility] =
    useState<boolean>(false);
  const [notUnderstand, setNotUnderstand] = useState<boolean>(false);
  const [monkeSize, setMonkeSize] = useState<number>(70);

  const onProgress = (curProg: FetchProgress) => {
    if (curProg === null || curProg.total === null) {
      return 0;
    }

    setDownloadProgress(curProg.downloaded / curProg.total);
  };

  const updateDataDirPathQuery = useQuery({
    queryKey: ["update-dir-path"],
    queryFn: () => getDownloadDirectoryPath(),
    staleTime: Infinity,
  });

  const closeExecAppBeforeUpdateMutation = useMutation({
    mutationFn: () => killProcess(),
    onSuccess: (isClosed) => {
      if (!isClosed) {
        setOpenErrorAlers({
          shouldOpenAlert: true,
          error:
            "Не удалось закрить приложение перед обновлением. Закройте в ручном режиме и попробуйте снова.",
        });
        return;
      }

      downloadArchiveMutation.mutate({
        destDir: updateDataDirPathQuery.data!,
        onProgress: onProgress,
      });
    },
    onError: (e) => {
      setOpenErrorAlers({
        shouldOpenAlert: true,
        error: `Не удалось закрыть приложение перед обновлением: ${e}`,
      });
    },
  });

  const downloadArchiveMutation = useMutation({
    mutationFn: (vars: {
      destDir: string;
      onProgress?: (p: FetchProgress) => void;
    }) =>
      downloadAndExtractLatestArchive(
        owner,
        repo,
        vars.destDir,
        vars.onProgress,
      ),
    onError: (e) =>
      setOpenErrorAlers({ shouldOpenAlert: true, error: e.message }),
    //Trigger update files on download finish
    onSuccess: (data) => {
      updateFilesMutation.mutate({
        targetDir: executableDirectoryPath!,
        sourceDirName: data.name,
      });
    },
  });

  const updateFilesMutation = useMutation({
    mutationFn: (vars: { targetDir: string; sourceDirName: string }) =>
      updateProgramFiles(vars.targetDir, vars.sourceDirName),
    onError: (e) =>
      setOpenErrorAlers({ shouldOpenAlert: true, error: e.message }),
    onSuccess: () => onUpdated(),
  });

  const onUpdateButtonClick = () => {
    if (
      updateDataDirPathQuery.isError ||
      updateDataDirPathQuery.data === undefined
    ) {
      setOpenErrorAlers({
        shouldOpenAlert: true,
        error: "Ошибка получения пути для сохранения архива.",
      });
      return;
    }

    if (executableDirectoryPath === undefined) {
      setOpenErrorAlers({
        shouldOpenAlert: true,
        error: "Путь к исполняемым файлам не указан.",
      });
      return;
    }

    if (isProcessRunning) {
      closeExecAppBeforeUpdateMutation.mutate();
      return;
    }

    downloadArchiveMutation.mutate({
      destDir: updateDataDirPathQuery.data,
      onProgress: onProgress,
    });
  };

  const showDownloadOptions =
    executableDirectoryPath !== undefined && currentExecVersion === undefined;

  const buttonTooltip = acceptResponsibility
    ? null
    : "Необходимо принять условия";

  const isUpdatable = useMemo(() => {
    return isEarlierVersion(currentExecVersion, githubVersion);
  }, [currentExecVersion, githubVersion]);

  return (
    <Box sx={{ p: 2 }}>
      <Typography
        variant="h5"
        sx={{ textAlign: "center", fontWeight: 700, mb: 4 }}
      >
        Обновление файлов
      </Typography>
      {isUpdatable && (
        <Box
          sx={{
            mb: 2,
            p: 1,
            textAlign: "center",
            backgroundColor: "#ff000018",
            color: "#FF0000",
            border: "1px solid #ff0000",
            borderRadius: 1,
          }}
        >
          <Typography sx={{ whiteSpace: "pre-line" }}>
            {`Скачивание и обновление файлов удалит ВСЕ файлы в папке [ ${executableDirectoryPath} ] !!!
          Если программа zui установлена в этой папке, она также будет удалена.`}
          </Typography>
          <Stack
            direction="row"
            sx={{ display: "flex", justifyContent: "center" }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={acceptResponsibility && !notUnderstand}
                  onChange={(_, check) => {
                    setAcceptResponsibility(check);
                    setNotUnderstand(!check);
                  }}
                  sx={{
                    color: "#ff0000",
                    "&.Mui-checked": {
                      color: "#0bc708",
                    },
                  }}
                />
              }
              label="Я понимаю"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={!acceptResponsibility && notUnderstand}
                  onChange={(_, check) => {
                    setNotUnderstand(check);
                    setAcceptResponsibility(!check);
                  }}
                  sx={{
                    color: "#ff0000",
                    "&.Mui-checked": {
                      color: "#fe9000",
                    },
                  }}
                />
              }
              label="Я НЕ понимаю"
            />
          </Stack>
          {notUnderstand && (
            <img
              src="/monke.jpg"
              style={{ width: monkeSize, borderRadius: 10 }}
              onClick={() => setMonkeSize((prev) => prev + 10)}
            />
          )}
        </Box>
      )}
      {currentExecVersion !== undefined &&
      currentExecVersion === githubVersion ? (
        <Typography sx={{ textAlign: "center" }}>
          Программа соответствует последней версии
        </Typography>
      ) : (
        <Stack sx={{ alignItems: "center" }}>
          <Stack
            direction="row"
            sx={{
              width: "100%",
              gap: 4,
              px: 1,
              py: 1,
              borderWidth: 1,
              borderStyle: "solid",
              borderColor: "light.main",
            }}
          >
            <Typography>Текущая версия: {currentExecVersion}</Typography>
            <Typography>
              Версия, доступная к скачиванию: {githubVersion}
            </Typography>
          </Stack>
          {showDownloadOptions && (
            <Typography sx={{ mt: 2 }}>
              Скачать в: [ {executableDirectoryPath} ]
            </Typography>
          )}
          {showDownloadOptions ? (
            <Tooltip title={buttonTooltip}>
              <span>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<CloudDownloadIcon />}
                  onClick={onUpdateButtonClick}
                  disabled={
                    !acceptResponsibility ||
                    updateDataDirPathQuery.isPending ||
                    updateDataDirPathQuery.isError ||
                    downloadArchiveMutation.isPending ||
                    updateFilesMutation.isPending
                  }
                  sx={{ mt: 3 }}
                >
                  Скачать
                </Button>
              </span>
            </Tooltip>
          ) : (
            <Tooltip title={buttonTooltip}>
              <span>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<ChangeCircleIcon />}
                  onClick={onUpdateButtonClick}
                  disabled={
                    !acceptResponsibility ||
                    currentExecVersion === undefined ||
                    updateDataDirPathQuery.isPending ||
                    updateDataDirPathQuery.isError ||
                    downloadArchiveMutation.isPending ||
                    updateFilesMutation.isPending
                  }
                  sx={{ mt: 3 }}
                >
                  Обновить
                </Button>
              </span>
            </Tooltip>
          )}
          {downloadArchiveMutation.isPending && (
            <LinearProgress
              variant="determinate"
              value={downloadProgress}
              min={0}
              max={1}
              sx={{ width: "90%", height: 8, mt: 4, borderRadius: 2 }}
            />
          )}
        </Stack>
      )}
      <Snackbar
        open={openErrorAlers.shouldOpenAlert}
        autoHideDuration={5000}
        onClose={() => setOpenErrorAlers({ shouldOpenAlert: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="error"
          onClose={() => setOpenErrorAlers({ shouldOpenAlert: false })}
        >
          {openErrorAlers.error}
        </Alert>
      </Snackbar>
    </Box>
  );
}
