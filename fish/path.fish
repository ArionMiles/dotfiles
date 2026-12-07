# ==============================================================================
# PATH
# ==============================================================================

# User bins
fish_add_path $HOME/bin $HOME/.local/bin $HOME/go/bin /usr/local/bin

# Use the Node version selected by NVM in Zsh.
set -l nvm_default_file $HOME/.nvm/alias/default
if test -r $nvm_default_file
    set -l nvm_default (string trim <$nvm_default_file)
    set -l nvm_bin $HOME/.nvm/versions/node/$nvm_default/bin
    if test -d $nvm_bin
        fish_add_path $nvm_bin
    end
end

# Add GNU coreutils to PATH (Homebrew on macOS)
if test -n "$HOMEBREW_PREFIX"
    fish_add_path $HOMEBREW_PREFIX/opt/coreutils/libexec/gnubin
end

# Neovim
fish_add_path /opt/nvim-linux-x86_64/bin

# Added by Obsidian
fish_add_path /Applications/Obsidian.app/Contents/MacOS
