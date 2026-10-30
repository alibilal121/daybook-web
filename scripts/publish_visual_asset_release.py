#!/usr/bin/env python3
"""Compatibility shim for the canonical backend-owned artwork export."""
import subprocess
raise SystemExit(subprocess.call(['bash','/home/eryducom/apps/erydu-api/assets/visual-library/sync_consumers.sh']))
