#!/usr/bin/env bash

# History settings
export HISTSIZE=50000
export SAVEHIST=10000

# Neovim
export EDITOR="nvim"
export VISUAL="zed --wait"

# Don’t clear the screen after quitting a manual page.
export MANPAGER='less -X'

export STARSHIP_CONFIG=$HOME/.config/starship/starship.toml

export PI_CODING_AGENT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/pi"

# Avoid issues with `gpg` as installed via Homebrew.
# https://stackoverflow.com/a/42265848/96656
GPG_TTY=$(tty)
export GPG_TTY

# Prefer US English and use UTF-8.
export LC_ALL=en_US.UTF-8
export LANG=en_US.UTF-8
