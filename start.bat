@echo off
cd /d "%~dp0site"
echo Сайт: http://localhost:8080  (в сети: http://IP-этого-компьютера:8080)
echo Остановить: Ctrl+C
python -m http.server 8080 || py -m http.server 8080
pause
