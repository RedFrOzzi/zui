import { Box, Button, Stack, Typography } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { open } from "@tauri-apps/plugin-dialog";
import { useEffect } from "react";
import { openFolder } from "./api/settingsApi";

interface NewPathSelectorParams {
  path: string | undefined;
  onPathChange: (newPath: string) => void;
}

export default function NewPathSelector({
  path,
  onPathChange,
}: NewPathSelectorParams) {
  const providePathMutation = useMutation({
    mutationFn: () =>
      open({
        multiple: false,
        directory: true,
        title: "Выбор папки",
        canCreateDirectories: false,
      }),
  });

  useEffect(() => {
    providePathMutation?.data && onPathChange?.(providePathMutation.data);
  }, [providePathMutation.data]);

  const openFolderMutation = useMutation({
    mutationFn: (path: string) => openFolder(path),
  });

  return (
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
        sx={{ textAlign: "center", fontWeight: 700, mb: 4 }}
      >
        Расположение исполняемых файлов
      </Typography>
      {(path === null || path === undefined) && (
        <Typography sx={{ p: 1, color: "error.main" }}>
          Путь к папке с исполняемыми файлами не найден. Укажи новый
        </Typography>
      )}
      <Stack direction="row">
        <Box
          sx={{
            minWidth: "50%",
            minHeight: "4ch",
            border: (t) => `1px solid ${t.palette.light.light}`,
            borderRadius: 1,
          }}
        >
          <Typography sx={{ px: 5, py: 1 }}>{path}</Typography>
        </Box>
        <Button
          variant="contained"
          disabled={!path}
          onClick={() => path && openFolderMutation.mutate(path)}
          sx={{ ml: 2 }}
        >
          Открыть
        </Button>
      </Stack>
      <Button
        variant="contained"
        onClick={() => providePathMutation.mutate()}
        sx={{ mt: 2 }}
      >
        Указать путь
      </Button>
    </Box>
  );
}
