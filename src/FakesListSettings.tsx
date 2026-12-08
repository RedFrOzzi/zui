import {
  Box,
  Button,
  DialogContent,
  FormControl,
  FormHelperText,
  Grid,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  commandReplaceActiveFake,
  FakeFile,
  FakeType,
  getFakesList,
} from "./api/fakesListApi";
import { useEffect, useState } from "react";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import HelpInfoComponent from "./HelpInfoComponent";

export default function FakesListSettings() {
  const [fakes, setFakes] = useState<FakeFile[]>([]);
  const [selectedDiscordFakeName, setSelectedDiscordFakeName] =
    useState<string>("");
  const [selectedGameFakeName, setSelectedGameFakeName] = useState<string>("");
  const [openHelp, setOpenHelp] = useState(false);

  const handleHelpDialogOnClose = () => {
    setOpenHelp(false);
  };

  const handleHelpButtonClick = () => {
    setOpenHelp(!openHelp);
  };

  const getFakesListQuery = useQuery({
    queryFn: () => getFakesList(),
    queryKey: ["fakes-list"],
  });

  useEffect(() => {
    if (!getFakesListQuery.data) return;

    setFakes(getFakesListQuery.data.fakes);
    setSelectedDiscordFakeName(
      getFakesListQuery.data.currentDiscord
        ? getFakesListQuery.data.currentDiscord
        : "",
    );
    setSelectedGameFakeName(
      getFakesListQuery.data.currentGame
        ? getFakesListQuery.data.currentGame
        : "",
    );
  }, [getFakesListQuery.data]);

  const replaceActiveFakeMutation = useMutation({
    mutationFn: (vars: { fakeType: FakeType; number: number }) =>
      commandReplaceActiveFake(vars.fakeType, vars.number),
    onSuccess: () => getFakesListQuery.refetch(),
  });

  const currentDiscFakeTitle = `Текущий фейк для Discord UDP:  ${getFakesListQuery.data?.currentDiscord ? getFakesListQuery.data.currentDiscord : "Неизвестно"}`;
  const currentGameFakeTitle = `Текущий фейк для GameFilter UDP:  ${getFakesListQuery.data?.currentGame ? getFakesListQuery.data.currentGame : "Неизвестно"}`;

  return (
    <>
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
            <HelpInfoComponent
              open={openHelp}
              onClose={handleHelpDialogOnClose}
            >
              <HelpContent />
            </HelpInfoComponent>
          </Grid>
          <Grid size={8}>
            <Typography
              variant="h5"
              sx={{ textAlign: "center", fontWeight: 700, mb: 2 }}
            >
              Fakes Lists
            </Typography>
          </Grid>
        </Grid>

        <Stack
          sx={{
            width: "100%",
            p: 1,
            alignItems: "center",
            border: "1px solid",
            borderColor: "light.main",
            borderRadius: 1,
            backgroundColor: "settings_bg_1.main",
          }}
        >
          <Stack
            direction="row"
            sx={{
              width: "100%",
              py: 1,
              px: 2,
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: "#00000041",
              borderRadius: 1,
            }}
          >
            <Typography sx={{ whiteSpace: "pre-wrap" }}>
              {currentDiscFakeTitle}
            </Typography>
            <FormControl sx={{ m: 1, minWidth: 120 }}>
              <Select
                aria-describedby={"select-helper-disc"}
                value={selectedDiscordFakeName}
                onChange={(e) => setSelectedDiscordFakeName(e.target.value)}
              >
                {fakes.map((f) => (
                  <MenuItem id={f.hash} value={f.name}>
                    {f.name}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText id={"select-helper-disc"}>
                Выбор нового фейка для замены
              </FormHelperText>
            </FormControl>
          </Stack>
          <Button
            variant="contained"
            sx={{ maxWidth: 150, mt: 2 }}
            disabled={
              selectedDiscordFakeName === getFakesListQuery.data?.currentDiscord
            }
            onClick={() => {
              const selectedFakeNumber = getFakesListQuery.data?.fakes?.find(
                (f) => f.name === selectedDiscordFakeName,
              );
              if (selectedFakeNumber) {
                replaceActiveFakeMutation.mutate({
                  fakeType: "discordUdp",
                  number: selectedFakeNumber.number,
                });
              }
            }}
          >
            Сохранить
          </Button>
        </Stack>

        <Stack
          sx={{
            width: "100%",
            mt: 1,
            p: 1,
            alignItems: "center",
            border: "1px solid",
            borderColor: "light.main",
            borderRadius: 1,
            backgroundColor: "settings_bg_1.main",
          }}
        >
          <Stack
            direction="row"
            sx={{
              width: "100%",
              py: 1,
              px: 2,
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: "#00000041",
              borderRadius: 1,
            }}
          >
            <Typography sx={{ whiteSpace: "pre-wrap" }}>
              {currentGameFakeTitle}
            </Typography>
            <FormControl sx={{ m: 1, minWidth: 120 }}>
              <Select
                aria-describedby={"select-helper-game"}
                value={selectedGameFakeName}
                onChange={(e) => setSelectedGameFakeName(e.target.value)}
              >
                {fakes.map((f) => (
                  <MenuItem id={f.hash} value={f.name}>
                    {f.name}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText id={"select-helper-game"}>
                Выбор нового фейка для замены
              </FormHelperText>
            </FormControl>
          </Stack>
          <Button
            variant="contained"
            sx={{ maxWidth: 150, mt: 2 }}
            disabled={
              selectedGameFakeName === getFakesListQuery.data?.currentGame
            }
            onClick={() => {
              const selectedFakeNumber = getFakesListQuery.data?.fakes?.find(
                (f) => f.name === selectedGameFakeName,
              );
              if (selectedFakeNumber) {
                replaceActiveFakeMutation.mutate({
                  fakeType: "gameFilterUdp",
                  number: selectedFakeNumber.number,
                });
              }
            }}
          >
            Сохранить
          </Button>
        </Stack>
      </Box>
    </>
  );
}

function HelpContent() {
  return (
    <>
      <DialogContent sx={{ px: 5 }}>
        <Typography>
          - Позволяет изменить шаблон по которому идет обход Discord или при
          включенном GameFilter. Некоторые стратегии самостоятельно выбирают
          fake и эта настройка на них не влияет. В основном влияет на "general"
          стратегии.
        </Typography>
      </DialogContent>
    </>
  );
}
