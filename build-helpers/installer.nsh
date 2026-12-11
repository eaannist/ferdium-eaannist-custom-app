; FerdiumECA installer page. Shown only when original Ferdium data or its
; uninstaller is present. User data is copied to %APPDATA%\FerdiumECA and is
; never written back over %APPDATA%\Ferdium.

Var FerdiumEcaDialog
Var ImportCheckbox
Var UninstallCheckbox
Var ImportChoice
Var UninstallChoice
Var OriginalUninstallCommand

!macro customInit
  StrCpy $ImportChoice 0
  StrCpy $UninstallChoice 0
  StrCpy $OriginalUninstallCommand ""
!macroend

!macro FerdiumEcaScanHive HIVE
  StrCpy $R1 0
  ${Do}
    ${If} $R1 > 4096
      ${ExitDo}
    ${EndIf}
    EnumRegKey $R2 ${HIVE} "Software\Microsoft\Windows\CurrentVersion\Uninstall" $R1
    ${If} $R2 == ""
      ${ExitDo}
    ${EndIf}
    ReadRegStr $R3 ${HIVE} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R2" "DisplayName"
    ${If} $R3 == "Ferdium"
      ReadRegStr $OriginalUninstallCommand ${HIVE} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R2" "QuietUninstallString"
      ${If} $OriginalUninstallCommand == ""
        ReadRegStr $OriginalUninstallCommand ${HIVE} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R2" "UninstallString"
        ${If} $OriginalUninstallCommand != ""
          StrCpy $OriginalUninstallCommand "$OriginalUninstallCommand /S"
        ${EndIf}
      ${EndIf}
      ${ExitDo}
    ${EndIf}
    IntOp $R1 $R1 + 1
  ${Loop}
!macroend

!macro customPageAfterChangeDir
  Page custom FerdiumEcaOptionsCreate FerdiumEcaOptionsLeave

  Function FerdiumEcaOptionsCreate
    ${If} ${Silent}
    ${OrIf} ${isUpdated}
      Abort
    ${EndIf}

    StrCpy $OriginalUninstallCommand ""
    !insertmacro FerdiumEcaScanHive HKCU
    ${If} $OriginalUninstallCommand == ""
      !insertmacro FerdiumEcaScanHive HKLM
    ${EndIf}

    StrCpy $R4 0
    ${If} ${FileExists} "$APPDATA\Ferdium\*.*"
    ${AndIfNot} ${FileExists} "$APPDATA\FerdiumECA\*.*"
      StrCpy $R4 1
    ${EndIf}

    ${If} $R4 == 0
    ${AndIf} $OriginalUninstallCommand == ""
      Abort
    ${EndIf}

    !insertmacro MUI_HEADER_TEXT "FerdiumECA" "Existing Ferdium installation"

    nsDialogs::Create 1018
    Pop $FerdiumEcaDialog
    ${If} $FerdiumEcaDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 28u "FerdiumECA stores user data in its own folder (%APPDATA%\FerdiumECA)."
    Pop $R6

    ${NSD_CreateCheckbox} 0 36u 100% 12u "Import Ferdium user data"
    Pop $ImportCheckbox
    ${If} $R4 == 1
      ${NSD_Check} $ImportCheckbox
    ${Else}
      EnableWindow $ImportCheckbox 0
    ${EndIf}

    ${NSD_CreateCheckbox} 0 54u 100% 12u "Uninstall Ferdium"
    Pop $UninstallCheckbox
    ${If} $OriginalUninstallCommand == ""
      EnableWindow $UninstallCheckbox 0
    ${EndIf}

    nsDialogs::Show
  FunctionEnd

  Function FerdiumEcaOptionsLeave
    StrCpy $ImportChoice 0
    StrCpy $UninstallChoice 0
    ${NSD_GetState} $ImportCheckbox $R5
    ${If} $R5 == ${BST_CHECKED}
      StrCpy $ImportChoice 1
    ${EndIf}
    ${NSD_GetState} $UninstallCheckbox $R5
    ${If} $R5 == ${BST_CHECKED}
      StrCpy $UninstallChoice 1
    ${EndIf}
  FunctionEnd
!macroend

!macro customInstall
  ${If} $ImportChoice == 1
  ${AndIfNot} ${FileExists} "$APPDATA\FerdiumECA\*.*"
    CreateDirectory "$APPDATA\FerdiumECA"
    DetailPrint "Importing Ferdium user data into %APPDATA%\FerdiumECA"
    ExecWait '"$SYSDIR\robocopy.exe" "$APPDATA\Ferdium" "$APPDATA\FerdiumECA" /E /COPY:DAT /R:1 /W:1 /NFL /NDL /NJH /NJS /NC /NS /NP' $R2
    DetailPrint "Import finished (robocopy exit $R2)"
  ${EndIf}

  ${If} $UninstallChoice == 1
  ${AndIf} $OriginalUninstallCommand != ""
    DetailPrint "Uninstalling Ferdium"
    ExecWait '"$SYSDIR\taskkill.exe" /IM Ferdium.exe /T /F' $R2
    ClearErrors
    ExecWait $OriginalUninstallCommand
    ClearErrors
  ${EndIf}
!macroend
