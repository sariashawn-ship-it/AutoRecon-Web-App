#!/bin/bash

echo "[*] AutoRecon-Web: Automation Setup Script"
echo "[*] Targeted for: Debian/Ubuntu/Kali Linux"

# Update system
sudo apt-get update

# Install Core Python Tools
sudo apt-get install -y python3 python3-pip python3-venv redis-server nmap

# Install Specialized Recon Tools
echo "[*] Installing Golang (Required for most tools)..."
sudo apt-get install -y golang

# Helper to install go tools
install_go_tool() {
    echo "[*] Installing $1..."
    go install -v $2@latest
    sudo ln -sf ~/go/bin/$1 /usr/local/bin/$1
}

install_go_tool "subfinder" "github.com/projectdiscovery/subfinder/v2/cmd/subfinder"
install_go_tool "httpx" "github.com/projectdiscovery/httpx/cmd/httpx"
install_go_tool "waybackurls" "github.com/tomnomnom/waybackurls"
install_go_tool "gau" "github.com/lc/gau/v2/cmd/gau"

echo "[*] Installing Amass..."
sudo apt-get install -y amass

# Setup Python Environment
echo "[*] Setting up Python Virtual Environment..."
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

echo "[+] Setup Complete!"
echo "[!] To start the application:"
echo "    1. Start Redis: sudo service redis-server start"
echo "    2. Start Flask: python3 app.py"
echo "    3. (Optional) Start Celery: celery -A tasks worker --loglevel=info"
