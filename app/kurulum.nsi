; Kırbaç — sayganweb.com tarafından yapıldı
; Kurulum + kaldırma programı (Windows "Uygulamalar" listesinde görünür)
Unicode true
SetCompressor /SOLID lzma

!define APPNAME   "Kırbaç"
!define EXENAME   "Kirbac.exe"
!define COMPANY   "sayganweb.com"
!ifndef VERSION
  !define VERSION "1.7.0"
!endif
!define UNKEY     "Software\Microsoft\Windows\CurrentVersion\Uninstall\Kirbac"

Name "${APPNAME}"
OutFile "dist\Kirbac-Kurulum-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Kirbac"
InstallDirRegKey HKCU "Software\Kirbac" "InstallDir"
RequestExecutionLevel user
BrandingText "Kırbaç — sayganweb.com"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "CompanyName" "${COMPANY}"
VIAddVersionKey "FileDescription" "Kırbaç Kurulum — sayganweb.com"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "sayganweb.com"

!include "MUI2.nsh"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Kırbaç kurulumuna hoş geldin"
!define MUI_WELCOMEPAGE_TEXT "Kırbaç, AI cevap yazarken o cevabın üstüne kırbaç indirir.$\r$\n$\r$\nsayganweb.com tarafından yapıldı.$\r$\n$\r$\nİstediğin zaman Ayarlar → Uygulamalar → Kırbaç → Kaldır ile silebilirsin; kaldırınca eklenen tüm hook'lar da temizlenir."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXENAME}"
!define MUI_FINISHPAGE_RUN_TEXT "Kırbaç'ı şimdi başlat"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"

Section "Kırbaç" SecMain
  ; açık olan eski sürümü kapat
  nsExec::Exec 'taskkill /F /IM ${EXENAME}'
  Sleep 500
  SetOutPath "$INSTDIR"
  File /r "dist\win-unpacked\*.*"
  File "icon.ico"
  WriteUninstaller "$INSTDIR\Kaldir.exe"

  CreateShortCut "$DESKTOP\Kırbaç.lnk" "$INSTDIR\${EXENAME}" "" "$INSTDIR\icon.ico" 0
  CreateDirectory "$SMPROGRAMS\Kırbaç"
  CreateShortCut "$SMPROGRAMS\Kırbaç\Kırbaç.lnk" "$INSTDIR\${EXENAME}" "" "$INSTDIR\icon.ico" 0
  CreateShortCut "$SMPROGRAMS\Kırbaç\Kırbaç'ı kaldır.lnk" "$INSTDIR\Kaldir.exe" "" "$INSTDIR\icon.ico" 0

  WriteRegStr HKCU "Software\Kirbac" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "Kırbaç (sayganweb.com)"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "${COMPANY}"
  WriteRegStr HKCU "${UNKEY}" "URLInfoAbout" "https://sayganweb.com"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  WriteRegStr HKCU "${UNKEY}" "QuietUninstallString" '"$INSTDIR\Kaldir.exe" /S'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" 260000
SectionEnd

Section "Uninstall"
  ; çalışan uygulamayı kapat
  nsExec::Exec 'taskkill /F /IM ${EXENAME}'
  Sleep 700
  ; Claude Code / Cursor hook'larını temizle + Windows açılışında başlatmayı kapat
  IfFileExists "$INSTDIR\${EXENAME}" 0 +2
    ExecWait '"$INSTDIR\${EXENAME}" --kaldir'
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Kirbac"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.Kirbac"

  Delete "$DESKTOP\Kırbaç.lnk"
  RMDir /r "$SMPROGRAMS\Kırbaç"
  RMDir /r "$INSTDIR"
  RMDir /r "$APPDATA\Kirbac"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\Kirbac"
SectionEnd
