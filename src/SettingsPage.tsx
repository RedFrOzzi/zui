import { Box, Divider, IconButton, Stack } from "@mui/material";
import NewPathSelector from "./NewPathSelector";
import CloseIcon from "@mui/icons-material/Close";
import Updater from "./Updater";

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
          inset: 0,
          zIndex: 1,
          background:
            "radial-gradient(50% 100% at 50% center, #141d38 0%, #0a0f20 120%)",
        }}
      >
        <IconButton
          onClick={onClose}
          sx={{ position: "fixed", top: 0, right: 0, m: 2 }}
        >
          <CloseIcon fontSize="large" />
        </IconButton>
        <Stack
          sx={{
            "& > *:nth-of-type(odd)": {
              backgroundColor: "rgba(255,255,255,0.03)",
            },
            "& > *:nth-of-type(even)": {
              backgroundColor: "rgba(255,255,255,0.08)",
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
        </Stack>
      </Box>
    </>
  );
}
