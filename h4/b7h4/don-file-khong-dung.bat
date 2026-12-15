@echo off
rem Chuyen cac file game KHONG con dung sang thu muc _backup (khong xoa).
rem Muon lay lai: chep nguoc tu _backup ve dung cho cu.
setlocal
set "SRC=%~dp0"
set "DST=%~dp0..\_backup\mat-vu-han-ngu-3d-file-khong-dung"
mkdir "%DST%\assets\landmarks" 2>nul
mkdir "%DST%\assets\models\props" 2>nul
move /Y "%SRC%assets\landmarks\*.jpg" "%DST%\assets\landmarks\" >nul
for %%F in (AsianDragon AsianPavilion ClassicStatue ClassicTruck EgyptJar EgyptTorch Obelisk PalmTree ParkBench PotOfCoals RealTree Streetlight) do (
  if exist "%SRC%assets\models\props\%%F.glb" move /Y "%SRC%assets\models\props\%%F.glb" "%DST%\assets\models\props\" >nul
)
echo Da chuyen xong sang: %DST%
pause
