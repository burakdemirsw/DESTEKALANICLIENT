@echo off
rem Claude köprüsünü başlatır (Görev Zamanlayıcısı'ndaki "Destek Alani Claude Koprusu" görevi bunu çalıştırır).
rem Çıktı data\worker.log dosyasına yazılır; dosya 5 MB'ı geçince baştan başlar.
rem Köprü 75 koduyla kapanırsa (yönetim sayfasından "Yeniden Başlat" / ayar kaydı) hemen yeniden açılır.
cd /d "%~dp0"
if not exist data mkdir data
:start
for %%F in (data\worker.log) do if %%~zF GTR 5000000 del data\worker.log
echo [%date% %time%] kopru baslatiliyor>> data\worker.log
node index.js >> data\worker.log 2>&1
if %errorlevel%==75 goto start
