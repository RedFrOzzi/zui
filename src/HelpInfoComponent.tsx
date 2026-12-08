import { Dialog, DialogProps, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

interface HelpInfoComponentProps extends DialogProps {
  open: boolean;
  onClose: () => void;
}

export default function HelpInfoComponent({
  open,
  onClose,
  children,
}: HelpInfoComponentProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      slotProps={{ paper: { sx: { backgroundColor: "settings_bg_2.main" } } }}
      sx={{ backgroundColor: "#0000007c" }}
    >
      <IconButton
        onClick={onClose}
        sx={{
          position: "absolute",
          right: 8,
          top: 8,
        }}
      >
        <CloseIcon />
      </IconButton>
      {children}
    </Dialog>
  );
}
