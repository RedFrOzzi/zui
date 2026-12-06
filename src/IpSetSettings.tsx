import {
  Alert,
  Box,
  Button,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  Snackbar,
  Typography,
} from "@mui/material";
import { getIpsetMode, IPSetMode, setIpsetMode } from "./api/ipsetApi";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

export default function IpSetSettings() {
  const [selectedMode, setSelectedMode] = useState<IPSetMode>("None");
  const [prevSelectedMode, setPrevSelectedMode] = useState<IPSetMode | null>(
    null,
  );
  const [openAlert, setOpenAlert] = useState<boolean>(false);

  const getIpSetModeQuery = useQuery({
    queryFn: () => getIpsetMode(),
    queryKey: ["get-ipset"],
  });

  useEffect(() => {
    if (getIpSetModeQuery.data) {
      setSelectedMode(getIpSetModeQuery.data);
      setPrevSelectedMode(getIpSetModeQuery.data);
    }
  }, [getIpSetModeQuery.data]);

  const setIpSetModeMutation = useMutation({
    mutationFn: (mode: IPSetMode) => setIpsetMode(mode),
  });

  const handleRadioCheck = (
    event: React.ChangeEvent<HTMLInputElement, Element>,
    _: boolean,
  ) => {
    setSelectedMode(event.target.value as IPSetMode);
  };

  const handleSaveClick = () => {
    if (selectedMode !== prevSelectedMode) {
      setIpSetModeMutation.mutate(selectedMode);
      setPrevSelectedMode(selectedMode);
      setOpenAlert(true);
    }
  };

  return (
    <>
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
          sx={{ textAlign: "center", fontWeight: 700, mb: 2 }}
        >
          Ip Set
        </Typography>
        <FormControl component="fieldset">
          <RadioGroup row>
            <FormControlLabel
              value="None"
              control={
                <Radio
                  checked={selectedMode === "None"}
                  onChange={handleRadioCheck}
                />
              }
              label="None"
            />
            <FormControlLabel
              value="Any"
              control={
                <Radio
                  checked={selectedMode === "Any"}
                  onChange={handleRadioCheck}
                />
              }
              label="Any"
            />
            <FormControlLabel
              value="Loaded"
              control={
                <Radio
                  checked={selectedMode === "Loaded"}
                  onChange={handleRadioCheck}
                />
              }
              label="Loaded"
            />
          </RadioGroup>
        </FormControl>
        <Button variant="contained" sx={{ mt: 2 }} onClick={handleSaveClick}>
          Сохранить
        </Button>
      </Box>

      <Snackbar
        open={openAlert}
        autoHideDuration={5000}
        onClose={() => setOpenAlert(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="warning" onClose={() => setOpenAlert(false)}>
          Чтобы изменения вступили в силу - перезапустите стратегию
        </Alert>
      </Snackbar>
    </>
  );
}
