import { Box, Divider, IconButton, Stack } from "@mui/material";
import NewPathSelector from "./NewPathSelector";
import CloseIcon from "@mui/icons-material/Close";
import Updater from "./Updater";
import GameFilterSettings from "./GameFilterSettings";
import IpSetSettings from "./IpSetSettings";
import ListsEditorComponent from "./ListsEditorComponent";
import YtWsSettingComponent from "./YtWsSettingComponent";
import FakesListSettings from "./FakesListSettings";
import AutoloadSetting from "./AutoloadSetting";

interface SettingsPageProps {
  currentExecVersion: string | undefined;
  githubVersion: string | undefined;
  executablePath: string | undefined;
  isProcessRunning: boolean | undefined;
  onPathChange: (newPath: string) => void;
  onClose: () => void;
  onApplicationUpdated: () => void;
}

export default function SettingsPage({
  currentExecVersion,
  githubVersion,
  executablePath,
  isProcessRunning,
  onPathChange,
  onClose,
  onApplicationUpdated,
}: SettingsPageProps) {
  return (
    <>
      <Box
        sx={{
          position: "fixed",
          top: 35,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1,
          pb: 7,
          background:
            "radial-gradient(50% 100% at 50% center, #141d38 0%, #0a0f20 120%)",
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
        <IconButton
          onClick={onClose}
          sx={{ position: "fixed", top: 35, right: 0, m: 2 }}
        >
          <CloseIcon fontSize="large" />
        </IconButton>
        <Stack
          sx={{
            "& > *:nth-of-type(even)": {
              backgroundColor: "rgba(255, 255, 255, 0.04)",
            },
          }}
        >
          <NewPathSelector onPathChange={onPathChange} path={executablePath} />
          <Divider />

          <Updater
            currentExecVersion={currentExecVersion}
            githubVersion={githubVersion}
            executableDirectoryPath={executablePath}
            isProcessRunning={isProcessRunning}
            onUpdated={onApplicationUpdated}
          />
          <Divider />

          <AutoloadSetting />
          <Divider />

          <GameFilterSettings />
          <Divider />

          <IpSetSettings />
          <Divider />

          <YtWsSettingComponent />
          <Divider />

          <ListsEditorComponent basePath={executablePath} />
          <Divider />

          <FakesListSettings />
          <Divider />
        </Stack>
      </Box>
    </>
  );
}
