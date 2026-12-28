# 제없알 아카이브 배포

GitHub Pages에서 정적 사이트로 실행됩니다. 서버나 로컬 PC를 계속 켜둘 필요가 없습니다.

## 공개 배포

이 폴더의 파일을 저장소의 main 브랜치에 넣고 GitHub의 Settings → Pages → Build and deployment → Source를 GitHub Actions로 선택합니다. Actions의 Publish site 작업을 실행하면 Pages 주소가 표시됩니다. 기존 프로젝트에 적용할 때는 원래 index.html을 calculator.html로 보존하세요.

작업은 매시간 공개 Funsoft 가치표를 다시 읽고 사이트를 배포합니다. 표의 갱신 시점은 출처 운영에 따릅니다. 화면의 자료 확인 시간은 가져온 시간입니다. 범위는 중간값을 사용하며 상한이 없는 값은 표시된 하한을 사용합니다.

## 디스코드 평균 연동

공식 서버 운영자의 동의와 채널 접근 권한이 있는 봇이 필요합니다. 봇은 해당 채널의 메시지 기록을 읽을 수 있어야 하고 Discord에서 메시지 내용 접근이 허용되어야 합니다. 초대 링크만으로는 연결되지 않습니다.

GitHub 저장소의 Actions secrets에 DISCORD_BOT_TOKEN을, Actions variables에 DISCORD_CHANNEL_IDS를 설정합니다. 채널 ID는 쉼표로 구분합니다. 토큰은 공개 파일이나 브라우저에 넣지 마세요.

현재 인식 형식은 한 줄에 `아이템명: 100 강방`입니다. 채널별 최근 100개 메시지 중 24시간 이내의 형식 일치 항목을 사용합니다. 같은 작성자의 가장 최근 값 하나를 사용하고 2명 이상일 때만 디스코드 평균을 표시합니다. 나머지는 공개 가치표 값을 유지합니다. 실제 채널 형식이 다르면 파서를 조정해야 합니다. 메시지 본문과 작성자 ID는 배포하지 않습니다. 공개 집계가 서버 규칙에 맞는지 운영자와 확인하세요.

## 로컬 확인

프로젝트 폴더에서 `python -m http.server 8000`을 실행한 뒤 브라우저에서 http://localhost:8000 을 엽니다. 공개 접속은 위 Pages 배포가 필요합니다.

게임 이미지 출처는 [Roblox UNTITLED RPG](https://www.roblox.com/games/118582391303761/UNTITLED-RPG)입니다. 이 프로젝트는 비공식 팬 도구입니다.
