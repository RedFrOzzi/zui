// import { Button, Input, Stack, Typography } from "@mui/material";
// import { useMutation, useQuery } from "@tanstack/react-query";
// import {
//   downloadAndExtractLatestArchive,
//   FetchProgress,
//   getLatestReleaseVersion,
// } from "./api/githubApi";
// import { useState } from "react";
// import { getDownloadDirectoryPath, updateProgramFiles } from "./api/updateApi";
// import { open } from "@tauri-apps/plugin-dialog";
// import { changeExecutingAppPath } from "./api/settingsApi";
// import {
//   listBatScripts,
//   runBatScript,
//   isProcessRunning,
//   killProcess,
// } from "./api/executingAppApi";

// export default function TestComponent() {
//   const owner = import.meta.env.VITE_GITHUB_REPO_OWNER;
//   const repo = import.meta.env.VITE_GITHUB_REPO;
//   // const processName = import.meta.env.VITE_PROCESS_NAME;
//   //   const fileName = import.meta.env.VITE_TMP_FILE_NAME;

//   const [progress, setProgress] = useState<FetchProgress | null>(null);
//   const [pp, setPp] = useState<string | null>(null);
//   const [inp, setInp] = useState<string>("");
//   const [batStr, setBatStr] = useState<string>("");
//   const [nameOfProc, setNameOfProc] = useState<string>("");

//   const {
//     data: version,
//     isLoading,
//     isFetching,
//     isError,
//     error,
//     refetch,
//   } = useQuery({
//     queryKey: ["github", "latest-version", owner, repo],
//     queryFn: () => getLatestReleaseVersion(owner, repo),
//     enabled: false,
//   });

//   const updateDataDirPath = useQuery({
//     queryKey: ["update-dir-path"],
//     queryFn: () => getDownloadDirectoryPath(),
//     staleTime: Infinity,
//   });

//   const {
//     mutate,
//     isPending,
//     data: dir,
//     isError: isMutError,
//     error: mutError,
//   } = useMutation({
//     mutationFn: (vars: {
//       destDir: string;
//       onProgress?: (p: FetchProgress) => void;
//     }) =>
//       downloadAndExtractLatestArchive(
//         owner,
//         repo,
//         vars.destDir,
//         vars.onProgress,
//       ),
//   });

//   const {
//     mutate: mutateUpdate,
//     isError: isUpdateError,
//     error: updateError,
//     isPending: isUpdatePending,
//     data: updateData,
//   } = useMutation({
//     mutationFn: (vars: { targetDir: string; sourceDirName: string }) =>
//       updateProgramFiles(vars.targetDir, vars.sourceDirName),
//   });

//   const onProgress = (curProg: FetchProgress) => {
//     setProgress(curProg);
//   };

//   const openDirs = async () => {
//     const a = await open({
//       multiple: false,
//       directory: true,
//       title: "Direcory picker",
//       canCreateDirectories: false,
//     });
//     setPp(a);
//   };

//   const changePathMut = useMutation({
//     mutationFn: (newPath: string) => changeExecutingAppPath(newPath),
//   });

//   const listBatsMutation = useMutation({
//     mutationFn: () => listBatScripts(),
//     mutationKey: ["get-list"],
//   });

//   const executeBat = useMutation({
//     mutationFn: (batName: string) => runBatScript(batName),
//     mutationKey: ["execute-bat"],
//   });

//   const isProcessRunningMut = useMutation({
//     mutationFn: (pName: string) => isProcessRunning(pName),
//   });

//   const killProcessMut = useMutation({
//     mutationFn: (procName: string) => killProcess(procName),
//   });

//   return (
//     <Stack sx={{ m: 10 }}>
//       <Typography>
//         {isLoading ? "Loading" : isFetching ? "Fetching" : version}
//       </Typography>
//       <Typography>{isError && `Error; ${error}`}</Typography>
//       <Button
//         onClick={() => refetch()}
//         disabled={isLoading || isFetching}
//         sx={{ minWidth: 50, minHeight: 50, backgroundColor: "red" }}
//       >
//         Check version
//       </Button>

//       <Typography>
//         {isPending
//           ? "Pending"
//           : `Path: ${dir?.extractedDir}, name: ${dir?.name}`}
//       </Typography>
//       <Button
//         onClick={() =>
//           mutate({
//             destDir: updateDataDirPath.data ?? "G:\\RustProjects\\Zui\\test",
//             onProgress: onProgress,
//           })
//         }
//         disabled={isPending}
//         sx={{ minWidth: 50, minHeight: 50, backgroundColor: "red" }}
//       >
//         Download archive
//       </Button>
//       <Typography>{isMutError && `Error: ${mutError}`}</Typography>
//       <Typography>{`Stage: ${progress?.stage}`}</Typography>
//       <Typography>{`Downloaded: ${progress?.downloaded}`}</Typography>
//       <Typography>{`Total: ${progress?.total}`}</Typography>

//       <Stack sx={{ mt: 10 }}>
//         <Button
//           onClick={() =>
//             mutateUpdate({
//               targetDir: "G:\\RustProjects\\Zui\\test\\asdasdasdw",
//               sourceDirName: dir?.name ?? " ",
//             })
//           }
//           disabled={isUpdatePending || !dir || !dir.extractedDir || !dir.name}
//           sx={{ minWidth: 50, minHeight: 50, backgroundColor: "red" }}
//         >
//           Update files
//         </Button>
//         <Typography>{isUpdateError && `Error: ${updateError}`}</Typography>
//         <Typography>{updateData?.copiedFiles}</Typography>
//         <Typography sx={{ mt: 10 }}>
//           {updateDataDirPath.isError &&
//             `Update folder not found: ${updateDataDirPath.error}`}
//         </Typography>
//         <Typography>{`Update folder is: ${updateDataDirPath.data}`}</Typography>
//       </Stack>
//       <Button onClick={() => openDirs()}>PICKER</Button>
//       <Typography>{`Picked path is: ${pp}`}</Typography>
//       <Input onChange={(e) => setInp(e.target.value)} />
//       <Typography>{`Input is: ${inp}`}</Typography>
//       <Button onClick={() => changePathMut.mutate(inp)}>
//         Change path to dir
//       </Button>
//       <Button onClick={() => listBatsMutation.mutate()}>
//         get list of bats
//       </Button>
//       {listBatsMutation.isSuccess &&
//         listBatsMutation.data?.map((item) => (
//           <Typography>{`bat: ${item}`}</Typography>
//         ))}
//       <Input onChange={(e) => setBatStr(e.target.value)}></Input>
//       <Button
//         onClick={() => {
//           executeBat.mutate(batStr);
//         }}
//       >
//         run random bat
//       </Button>

//       <Typography>CHECK IF PROCESS RUNNING</Typography>
//       <Input
//         title="proc name"
//         onChange={(e) => setNameOfProc(e.target.value)}
//       ></Input>
//       <Button
//         onClick={() => {
//           isProcessRunningMut.mutate(nameOfProc);
//         }}
//       >
//         Chack If Process runs
//       </Button>
//       <Typography>
//         {isProcessRunningMut.isSuccess && isProcessRunningMut.data === true
//           ? "YES"
//           : "NO"}
//       </Typography>
//       <Button
//         onClick={() => {
//           killProcessMut.mutate(nameOfProc);
//         }}
//       >
//         Kill Process
//       </Button>
//     </Stack>
//   );
// }
