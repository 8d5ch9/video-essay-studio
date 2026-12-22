@echo off
if defined ESSAY_NODE (
  "%ESSAY_NODE%" "%~dp0..\scripts\essay.mjs" %*
) else (
  node "%~dp0..\scripts\essay.mjs" %*
)
