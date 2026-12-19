#!/bin/zsh
cd -- "$(dirname "$0")" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null || ! node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"; then
  echo "请先安装 Node.js 22 或更新版本。"
  read -r "?按回车关闭。"
  exit 1
fi
unset OPENAI_API_KEY ECHO_OPENAI_MODEL
node ai/launch.mjs
result=$?
if ((result)); then
  read -r "?按回车关闭。"
fi
exit $result
