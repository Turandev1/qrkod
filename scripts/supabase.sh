#!/bin/sh
# Runs the Supabase CLI. Without access to a Docker daemon it uses rootless Podman.
if ! docker info >/dev/null 2>&1; then
  systemctl --user start podman.socket || exit 1
  export DOCKER_HOST="unix:///run/user/$(id -u)/podman/podman.sock"
  PATH="$(cd "$(dirname "$0")/podman" && pwd):$PATH"
fi
exec supabase "$@"
