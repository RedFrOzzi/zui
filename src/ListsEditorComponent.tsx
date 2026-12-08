import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LIST_FILES,
  ListFileName,
  readListFile,
  writeListFile,
} from "./api/listsApi";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import HelpInfoComponent from "./HelpInfoComponent";

export default function ListsEditorComponent({
  basePath,
}: {
  basePath: string | undefined;
}) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [openHelp, setOpenHelp] = useState(false);

  const handleDialogOnClose = () => {
    setOpenHelp(false);
  };

  const handleHelpButtonClick = () => {
    setOpenHelp(!openHelp);
  };

  return (
    <>
      {basePath && (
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
                  sx={{
                    border: "1px solid",
                    borderRadius: "50%",
                    fontSize: 25,
                  }}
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
                Game Filter
              </Typography>
            </Grid>
          </Grid>

          <Button variant="contained" onClick={() => setEditorOpen(true)}>
            Редактировать списки
          </Button>
          <ListsEditorModal
            open={editorOpen}
            onClose={() => setEditorOpen(false)}
            basePath={basePath}
          />
        </Box>
      )}
    </>
  );
}

interface ListsEditorModalProps {
  open: boolean;
  onClose: () => void;
  basePath: string;
}

interface EditRow {
  id: string;
  text: string;
  originalText: string;
  editing: boolean;
}

const newId = () => crypto.randomUUID();

function ListsEditorModal({ open, onClose, basePath }: ListsEditorModalProps) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<ListFileName>(LIST_FILES[0]);
  const [rows, setRows] = useState<EditRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState<
    { action: "close" } | { action: "changeFile"; target: ListFileName } | null
  >(null);

  const fileQuery = useQuery({
    queryKey: ["list-file", basePath, selectedFile],
    queryFn: () => readListFile(basePath, selectedFile),
    enabled: open && !!basePath,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  // Sync server data into editable rows
  useEffect(() => {
    if (!fileQuery.data) return;
    setRows(
      fileQuery.data.map((text) => ({
        id: newId(),
        text,
        originalText: text,
        editing: false,
      })),
    );
    setDirty(false);
  }, [fileQuery.data, open]);

  // Reset local state when the modal closes
  useEffect(() => {
    if (!open) {
      setRows([]);
      setDirty(false);
      setSelectedFile(LIST_FILES[0]);
    }
  }, [open]);

  const saveMutation = useMutation({
    mutationFn: (lines: string[]) =>
      writeListFile(basePath, selectedFile, lines),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["list-file", basePath, selectedFile],
      });
      setDirty(false);
    },
  });

  //Button actions
  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: newId(), text: "", originalText: "", editing: true },
    ]);
    setDirty(true);
  };

  const startEdit = (id: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, editing: true, originalText: r.text } : r,
      ),
    );
  };

  const confirmEdit = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, editing: false } : r)),
    );
  };

  const cancelEdit = (id: string) => {
    setRows((prev) => {
      const row = prev.find((r) => r.id === id);
      if (!row) return prev;
      if (row.originalText === "") return prev.filter((r) => r.id !== id);
      return prev.map((r) =>
        r.id === id ? { ...r, editing: false, text: row.originalText } : r,
      );
    });
  };

  const updateText = (id: string, text: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, text } : r)));
    setDirty(true);
  };

  const deleteRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
    setDirty(true);
  };

  const handleSave = () => {
    const lines = rows.map((r) => r.text.trim()).filter(Boolean);
    saveMutation.mutate(lines);
  };

  const handleFileChange = (newFile: ListFileName) => {
    if (newFile === selectedFile) return;
    if (dirty) {
      setConfirm({ action: "changeFile", target: newFile });
      return;
    }
    setRows([]);
    setDirty(false);
    setSelectedFile(newFile);
  };

  const handleConfirmYes = () => {
    if (!confirm) return;

    if (confirm.action === "close") {
      setConfirm(null);
      onClose();
    } else if (confirm.action === "changeFile") {
      setConfirm(null);
      setRows([]);
      setDirty(false);
      setSelectedFile(confirm.target);
    }
  };

  const handleConfirmNo = () => setConfirm(null);

  const handleClose = () => {
    if (dirty) {
      setConfirm({ action: "close" });
      return;
    }
    onClose();
  };

  if (open && !basePath) {
    return (
      <Dialog open onClose={onClose}>
        <DialogTitle>Ошибка</DialogTitle>
        <DialogContent>
          <Typography color="error">
            basePath не задан — невозможно открыть редактор списков.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    );
  }

  const busy = fileQuery.isLoading || saveMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ backgroundColor: "darkblue.main" }}>
          Редактор списков
        </DialogTitle>

        <DialogContent
          dividers
          sx={{
            backgroundColor: "darkblue.main",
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
          <FormControl fullWidth size="small">
            <InputLabel id="list-file-label">Файл</InputLabel>
            <Select
              labelId="list-file-label"
              label="Файл"
              value={selectedFile}
              onChange={(e) => handleFileChange(e.target.value as ListFileName)}
              disabled={busy}
            >
              {LIST_FILES.map((f) => (
                <MenuItem key={f} value={f}>
                  {f}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {fileQuery.isError && (
            <Typography color="error" sx={{ mt: 2 }}>
              Ошибка загрузки: {(fileQuery.error as Error).message}
            </Typography>
          )}

          <Box
            sx={{
              mt: 2,
              position: "relative",
              backgroundColor: "darkblue.main",
              border: "1px solid",
              borderColor: "light.main",
              borderRadius: 1,
              maxHeight: 420,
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
            {fileQuery.isLoading && (
              <LinearProgress sx={{ position: "sticky", top: 0, zIndex: 1 }} />
            )}

            {!fileQuery.isLoading && rows.length === 0 && (
              <Typography sx={{ p: 2 }} color="text.primary">
                Список пуст. Нажмите «Добавить URL», чтобы добавить строку.
              </Typography>
            )}

            {rows.map((row) => (
              <Stack
                key={row.id}
                direction="row"
                spacing={1}
                sx={{
                  p: 1,
                  alignItems: "center",
                  borderBottom: "1px solid",
                  borderColor: "light.main",
                  "&:last-of-type": { borderBottom: "none" },
                }}
              >
                {row.editing ? (
                  <TextField
                    autoFocus
                    fullWidth
                    size="small"
                    value={row.text}
                    placeholder="domain.example.abc"
                    onChange={(e) => updateText(row.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") confirmEdit(row.id);
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        cancelEdit(row.id);
                      }
                    }}
                  />
                ) : (
                  <Typography
                    sx={{
                      flex: 1,
                      fontFamily: "monospace",
                      fontSize: 14,
                      wordBreak: "break-all",
                    }}
                  >
                    {row.text || <em>(пусто)</em>}
                  </Typography>
                )}

                {row.editing ? (
                  <>
                    <IconButton
                      size="small"
                      color="success"
                      onClick={() => confirmEdit(row.id)}
                    >
                      <CheckIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => cancelEdit(row.id)}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </>
                ) : (
                  <IconButton size="small" onClick={() => startEdit(row.id)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                )}

                <IconButton
                  size="small"
                  color="error"
                  onClick={() => deleteRow(row.id)}
                  disabled={row.editing}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Stack>
            ))}
          </Box>

          {saveMutation.isError && (
            <Typography color="error" sx={{ mt: 1 }}>
              Ошибка сохранения: {(saveMutation.error as Error).message}
            </Typography>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            py: 2,
            justifyContent: "space-between",
            backgroundColor: "darkblue.main",
          }}
        >
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addRow}
            sx={{ ml: 2, borderColor: "light.main" }}
            disabled={busy}
          >
            Добавить URL
          </Button>

          <Box>
            <Button onClick={handleClose} disabled={saveMutation.isPending}>
              Отмена
            </Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={busy || !dirty}
              sx={{ mx: 2 }}
            >
              {saveMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>

      <Dialog
        open={!!confirm}
        onClose={handleConfirmNo}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              backgroundColor: "darkblue.main",
            },
          },
        }}
      >
        <DialogTitle>Несохранённые изменения</DialogTitle>
        <DialogContent>
          <Typography>
            {confirm?.action === "close"
              ? "Закрыть редактор без сохранения изменений?"
              : "Сменить файл без сохранения изменений?"}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleConfirmNo}>Отмена</Button>
          <Button onClick={handleConfirmYes} variant="contained" color="error">
            {confirm?.action === "close" ? "Закрыть" : "Сменить"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function HelpContent() {
  return (
    <>
      <DialogContent sx={{ px: 5 }}>
        <Typography>
          - Позволяет добавлять и удалять адреса для обхода в определенные
          пользователем списки.
        </Typography>
        <Typography>
          - После изменения списков требуется перезапуск стратегии.
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Typography>Важно: Не остовлять списки пустыми!</Typography>
      </DialogContent>
    </>
  );
}
