# usage-panel

Claude Code 모드: 현재 모델과 effort, 컨텍스트 사용량, 요금제 한도(5시간/주간), 세션 비용을 프롬프트 위 한 줄로 보여줍니다.

![사용량 줄 예시: Opus 5.5 · xhigh, 컨텍스트 19%, 5시간 17%, 주간 33%, $6.53](docs/screenshot.png)

컨텍스트 %는 `/context` 처럼 자동 압축 창(`/autocompact`, 모델에 따라 400K 등) 기준입니다.

Claude Code v2.1.358에서 테스트했습니다.

줄 끝의 `끄기` 버튼으로 접고, 남는 `사용량 보기` 버튼으로 다시 켭니다. `/usage-panel` 로도 전환됩니다 (상태는 다음 세션에도 유지). effort는 시작할 때 저장된 기본값을, `/effort`·`/model` 직후엔 바뀐 값을, 응답이 오면 실제 적용된 값을 보여줍니다.

## 설치

```
npx github:bbabbico/usage-panel
```

컴퓨터에 있는 Claude Code와 Codex를 찾아 보여주고, 고른 곳에 설치합니다 (Node 18 이상).

Claude Code에만 직접 설치하려면:

```
claude plugin marketplace add bbabbico/usage-panel
claude plugin install usage-panel@usage-panel
```

### Codex

Codex는 화면을 그리는 플러그인이 없어서, `~/.codex/config.toml` 의 `[tui]` 에 Codex 내장 상태줄 항목을 넣습니다 (원래 파일은 `config.toml.bak` 으로 남김):

```toml
[tui]
status_line = ["model-with-reasoning", "context-used", "five-hour-limit", "weekly-limit"]
```

모델·reasoning effort, 컨텍스트, 5시간/주간 한도가 Codex CLI 아래 상태줄에 나옵니다. 비용 표시와 `끄기` 버튼은 없고, 항목은 Codex의 `/statusline` 으로 바꿉니다.

## 업데이트

```
claude plugin update usage-panel@usage-panel
```
