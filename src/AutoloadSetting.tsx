import {
  Box,
  Button,
  DialogContent,
  Grid,
  IconButton,
  Typography,
} from "@mui/material";
import HelpInfoComponent from "./HelpInfoComponent";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import { useState } from "react";
import { enable, disable, isEnabled } from "@tauri-apps/plugin-autostart";
import { useMutation, useQuery } from "@tanstack/react-query";

export default function AutoloadSetting() {
  const [openHelp, setOpenHelp] = useState(false);

  const handleHelpDialogOnClose = () => {
    setOpenHelp(false);
  };

  const handleHelpButtonClick = () => {
    setOpenHelp(!openHelp);
  };

  const isEnambledQuery = useQuery({
    queryFn: () => isEnabled(),
    queryKey: ["is-autoload-enabled"],
  });

  const enableMutation = useMutation({
    mutationFn: () => enable(),
    onSuccess: () => isEnambledQuery.refetch(),
  });

  const disableMutation = useMutation({
    mutationFn: () => disable(),
    onSuccess: () => isEnambledQuery.refetch(),
  });

  const handleSwich = () => {
    if (isEnambledQuery.data) {
      disableMutation.mutate();
    } else {
      enableMutation.mutate();
    }
  };

  console.log(isEnambledQuery.data);

  return (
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
              sx={{ border: "1px solid", borderRadius: "50%", fontSize: 25 }}
            />
          </IconButton>
          <HelpInfoComponent open={openHelp} onClose={handleHelpDialogOnClose}>
            <HelpContent />
          </HelpInfoComponent>
        </Grid>
        <Grid size={8}>
          <Typography
            variant="h5"
            sx={{ textAlign: "center", fontWeight: 700, mb: 2 }}
          >
            Автозагрузка
          </Typography>
        </Grid>
      </Grid>

      <Box sx={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
        {isEnambledQuery.data ? (
          <CheckCircleIcon fontSize="large" sx={{ color: "#0c9041", mr: 2 }} />
        ) : (
          <CancelIcon fontSize="large" sx={{ color: "#9a0d0d", mr: 2 }} />
        )}
        <Typography>
          {isEnambledQuery.data
            ? "Автозагрузка включена"
            : "Автозагрузка выключена"}
        </Typography>
        <Button
          onClick={handleSwich}
          sx={{
            ml: 3,
            backgroundColor: isEnambledQuery.data ? "#9a0d0d" : "#0c9041",
          }}
        >
          {isEnambledQuery.data ? "Выключить" : "Включить"}
        </Button>
      </Box>
    </Box>
  );
}

function HelpContent() {
  return (
    <>
      <DialogContent sx={{ px: 5 }}>
        <Typography>
          Добавляет или удаляет данное приложение в автозагрузку при старте
          системы.
        </Typography>
      </DialogContent>
    </>
  );
}
