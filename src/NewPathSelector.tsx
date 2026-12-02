import { Box, Button, Paper, Typography } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { open } from "@tauri-apps/plugin-dialog";

interface NewPathSelectorParams {
  onPathChange: (newPath: string) => void;
}

export default function NewPathSelector({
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
    if (!providePathMutation.data) return;

    onPathChange?.(providePathMutation.data);
  }, [providePathMutation.data]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        mt: 5,
        px: 5,
        py: 2,
        bgcolor: "darkblue.main",
        borderRadius: 2,
        boxShadow: 10,
      }}
    >
      {!providePathMutation.data && (
        <Typography sx={{ p: 1, color: "error.main" }}>
          Путь к папке с исполняемыми файлами не найден. Укажи новый
        </Typography>
      )}
      <Box
        sx={{
          minWidth: "50%",
          minHeight: "4ch",
          border: (t) => `1px solid ${t.palette.light.light}`,
          borderRadius: 1,
        }}
      >
        <Typography sx={{ px: 5, py: 1 }}>
          {providePathMutation.isSuccess && providePathMutation.data}
        </Typography>
      </Box>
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
