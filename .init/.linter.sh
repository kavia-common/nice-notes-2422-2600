#!/bin/bash
cd /home/kavia/workspace/code-generation/nice-notes-2422-2600/NiceNotesMonolithicContainer
npm run build
EXIT_CODE=$?
if [ $EXIT_CODE -ne 0 ]; then
   exit 1
fi

