import { Command } from "commander";
import { CliError } from "../core/errors";

const ROOT_COMMANDS = ["auth", "api", "memo", "todo", "config", "status", "completion", "version"];

function renderBash(): string {
  return `#!/usr/bin/env bash
_agv_completions() {
  local cur
  cur="\${COMP_WORDS[COMP_CWORD]}"
  COMPREPLY=( $(compgen -W "${ROOT_COMMANDS.join(" ")}" -- "$cur") )
}
complete -F _agv_completions agv
`;
}

function renderZsh(): string {
  return `#compdef agv
_arguments "1:command:(${ROOT_COMMANDS.join(" ")})"
`;
}

function renderFish(): string {
  return ROOT_COMMANDS.map((cmd) => `complete -c agv -f -a ${cmd}`).join("\n") + "\n";
}

export function createCompletionCommand(): Command {
  const command = new Command("completion")
    .description("output shell completion script")
    .argument("<shell>", "bash | zsh | fish")
    .action((shell: string) => {
      const normalized = String(shell).toLowerCase();
      let script: string | undefined;
      if (normalized === "bash") {
        script = renderBash();
      } else if (normalized === "zsh") {
        script = renderZsh();
      } else if (normalized === "fish") {
        script = renderFish();
      }

      if (!script) {
        throw new CliError(`Unsupported shell: ${shell}`, {
          code: "UNSUPPORTED_SHELL",
          exitCode: 2,
        });
      }

      process.stdout.write(script);
    });

  return command;
}
