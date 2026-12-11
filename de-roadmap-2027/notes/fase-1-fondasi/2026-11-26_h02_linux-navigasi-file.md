/ : (Root Directory) titik tertinggi dari seluruh sistem file linux. menjadi titik awal menulis jalur (path) konfigurasi sistem atau container docker.

/home : direktori induk yang menampung folder pribadi seluruh akun pengguna (user) didalm sistem misalnya /home/user. kegunaannya di data engineer tempat aman untuk meyimpan project lokal dan repo git.

~ : (Tilde / Home User Aktif), shortcut otomatis merujuk pada folder pengguna yg sedang login (misalnya username mu bdicky, maka /home/bdicky sama denagn ~). mepercepat navigasi terminal agar tidak perlu mengetik berulang kali.

/etc : (Editable Text Configurations), tempat seluruh file konfigurasi sistem operasi dan aplikasi yg terinstal. kegunaan DE, saat mengatur database postgreSQL (postgresql.conf), pengaturan jaringan atau jadwal otomatisasi tugas, filenya disimpan dalam forder ini.

/var : Variabel Data, tempat simpan data yg terus berubah secara dinamais selama sistem berjalan contoh /var/log menyimpan file error sistem. kegunakan DE, lokasi paling pertama di perisak saat pipiline data, database, webserver mengalami crash di malam hari untuk mencari peyebab errornya.

/tmp : Temporary Files, ruang penyimpanan file sementara yg di akses oleh semaua aplikasi. isi folder ini otomatis dihapus saat server restart. kegunakan DE, sering di pakai oleh skrip ETIL untuk menrauh file hasil unduhan sementara sebelum diproses dan diunggah ke data warehouse. (tidak boleh meyimpan data penting)


Path Absolut vs Path Relatif : 
Absolut : alamat lengkap sebuah file/folder yang selalu dimulai dari titik paling atas (/ dan ~), contoh cd ~/de-roadmap-2027. di pakai saat mau langsung melompat ke file atau folder yang mau di tuju.

Relatif : 


